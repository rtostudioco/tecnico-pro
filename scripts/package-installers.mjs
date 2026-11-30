import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const platform = process.platform;
if (platform !== "win32" && platform !== "linux") {
  throw new Error("Desktop installers are currently built on Windows and Linux runners only.");
}

const unpackedName = platform === "win32" ? "win-unpacked" : "linux-unpacked";
const sourceApp = path.join(root, "release", unpackedName, "resources", "app");
const installerApp = path.join(root, "release", "installer-app");
const output = path.join(root, "release", "installers");
const config = path.join(root, "electron-builder.config.cjs");
const electronPackage = JSON.parse(await fs.readFile(path.join(root, "node_modules", "electron", "package.json"), "utf8"));

for (const required of [
  path.join(sourceApp, "electron", "main.cjs"),
  path.join(sourceApp, "server", "server.js"),
  path.join(sourceApp, "server", "node_modules", "@prisma", "client"),
  path.join(sourceApp, "server", "node_modules", ".prisma", "client"),
  path.join(sourceApp, "server", "prisma", "migrations", "migration_lock.toml"),
]) {
  await fs.access(required);
}

await fs.rm(installerApp, { recursive: true, force: true });
await fs.mkdir(installerApp, { recursive: true });
await fs.cp(sourceApp, installerApp, { recursive: true, preserveTimestamps: true });
await fs.writeFile(
  path.join(installerApp, "package.json"),
  JSON.stringify({
    name: "tecnico-pro-desktop",
    productName: "Técnico Pro",
    version: "0.1.0",
    description: "Técnico Pro desktop IT service management application",
    author: "RTO Studio",
    desktopName: "Tecnico Pro",
    private: true,
    main: "electron/main.cjs",
  }, null, 2) + "\n",
  "utf8",
);
await fs.rm(output, { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });

const cli = path.join(root, "node_modules", "electron-builder", "cli.js");
await fs.access(cli);
const targetArgs = platform === "win32" ? ["--win", "nsis"] : ["--linux", "AppImage", "deb"];
const args = [cli, "--projectDir", root, "--config", config, "--publish", "never", ...targetArgs];

await new Promise((resolve, reject) => {
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: process.env,
    stdio: "inherit",
    windowsHide: true,
  });
  child.once("error", reject);
  child.once("close", (code, signal) => {
    if (code === 0) resolve();
    else reject(new Error("electron-builder failed with exit code " + String(code) + " and signal " + String(signal) + "."));
  });
});

const entries = await fs.readdir(output);
const expected = platform === "win32" ? [".exe"] : [".AppImage", ".deb"];
for (const extension of expected) {
  const artifact = entries.find((entry) => entry.endsWith(extension) && !entry.endsWith(".blockmap"));
  if (!artifact) throw new Error("Installer output is missing the expected " + extension + " artifact.");
  const stat = await fs.stat(path.join(output, artifact));
  if (!stat.isFile() || stat.size < 1024 * 1024) {
    throw new Error("Installer artifact is unexpectedly small or is not a file: " + artifact);
  }
  console.log("Verified installer artifact:", path.join(output, artifact), "(" + stat.size + " bytes)");
}

const packagedDirectory = path.join(output, platform === "win32" ? "win-unpacked" : "linux-unpacked");
const packagedServer = path.join(packagedDirectory, "resources", "app", "server");
await fs.access(path.join(packagedServer, "server.js"));
await fs.access(path.join(packagedServer, "node_modules", "@prisma", "client"));
await fs.access(path.join(packagedServer, "prisma-cli", "node_modules", "prisma", "build", "index.js"));
const packagedEntries = await fs.readdir(packagedDirectory);
const packagedBinaryName = platform === "win32"
  ? packagedEntries.find((entry) => entry.toLowerCase().endsWith(".exe") && !entry.toLowerCase().includes("uninstall"))
  : "tecnico-pro";
if (!packagedBinaryName) throw new Error("electron-builder output does not contain the application executable.");
const packagedBinary = path.join(packagedDirectory, packagedBinaryName);
await fs.access(packagedBinary);

// Exercise the actual electron-builder app directory, not only the earlier
// hand-staged bundle. This catches missing server/Prisma files in installer input.
await new Promise((resolve, reject) => {
  const command = platform === "linux" ? "xvfb-run" : packagedBinary;
  const args = platform === "linux" ? ["-a", packagedBinary, "--no-sandbox"] : [];
  const child = spawn(command, args, {
    cwd: packagedDirectory,
    env: { ...process.env, TP_DESKTOP_SMOKE_TEST: "1" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let stdout = "";
  let stderr = "";
  let settled = false;
  const finish = (error) => {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    if (error) reject(error);
    else resolve();
  };
  child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  child.once("error", (error) => finish(new Error("Installer app bundle could not launch: " + error.message)));
  child.once("close", (code, signal) => {
    if (code !== 0) {
      finish(new Error("Installer app bundle exited with code " + String(code) + " and signal " + String(signal) + ".\\n" + (stdout + "\\n" + stderr).slice(-8000)));
      return;
    }
    if (!stdout.includes("TP_DESKTOP_SMOKE_READY")) {
      finish(new Error("Installer app bundle exited without authenticated server readiness.\\n" + (stdout + "\\n" + stderr).slice(-8000)));
      return;
    }
    finish();
  });
  const timeout = setTimeout(() => {
    child.kill();
    finish(new Error("Installer app bundle did not complete its startup smoke test within 45 seconds.\\n" + (stdout + "\\n" + stderr).slice(-8000)));
  }, 45000);
});
console.log("Verified electron-builder app bundle startup, authenticated readiness, and clean exit.");

// Exercise the installer artifacts themselves in isolated temporary directories.
// Windows performs a silent per-user NSIS install, launches the installed app,
// then uninstalls it. Linux extracts both native formats and launches each app.
await new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(root, "scripts", "installer-install-smoke.mjs")], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
    windowsHide: true,
  });
  child.once("error", reject);
  child.once("close", (code, signal) => {
    if (code === 0) resolve();
    else reject(new Error("Installer installation smoke test failed with exit code " + String(code) + " and signal " + String(signal) + "."));
  });
});

console.log("Desktop installer build completed for", platform, "using Electron", electronPackage.version, ".");
console.log("Artifacts are unsigned CI candidates; no release was published.");
