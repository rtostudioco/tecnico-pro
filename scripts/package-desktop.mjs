import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const electronPackageDirectory = path.dirname(require.resolve("electron"));
// Ensure the Electron runtime binary exists even when the package manager was
// configured to skip install scripts in the CI or build environment.
execFileSync(process.execPath, [path.join(electronPackageDirectory, "install.js")], { cwd: root, stdio: "inherit", env: process.env });
const electronBinaryPath = require("electron");
const electronDist = path.dirname(electronBinaryPath);
const stagedServer = path.join(root, "dist", "desktop", "app");
const releaseRoot = path.join(root, "release");
const platform = process.platform;

if (platform !== "win32" && platform !== "linux") {
  throw new Error("Unpacked desktop smoke packaging currently supports Windows and Linux CI runners only.");
}
const outputName = platform === "win32" ? "win-unpacked" : "linux-unpacked";
const output = path.join(releaseRoot, outputName);
const electronBinary = path.basename(electronBinaryPath);
const productBinary = platform === "win32" ? "Tecnico Pro.exe" : "tecnico-pro";

await fs.access(path.join(stagedServer, "server.js"));
await fs.access(electronBinaryPath);
await fs.rm(output, { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });
await fs.cp(electronDist, output, { recursive: true, preserveTimestamps: true });

const originalBinary = path.join(output, electronBinary);
const renamedBinary = path.join(output, productBinary);
await fs.rename(originalBinary, renamedBinary);

const appDirectory = path.join(output, "resources", "app");
await fs.mkdir(path.join(appDirectory, "electron"), { recursive: true });
await fs.mkdir(path.join(appDirectory, "server"), { recursive: true });
await fs.cp(path.join(root, "electron"), path.join(appDirectory, "electron"), { recursive: true });
await fs.cp(stagedServer, path.join(appDirectory, "server"), { recursive: true });
await fs.writeFile(
  path.join(appDirectory, "package.json"),
  JSON.stringify({ name: "tecnico-pro-desktop", version: "0.1.0", main: "electron/main.cjs", private: true }, null, 2) + "\n",
  "utf8"
);

const checks = [
  renamedBinary,
  path.join(output, "resources", "app", "package.json"),
  path.join(output, "resources", "app", "electron", "main.cjs"),
  path.join(output, "resources", "app", "server", "server.js"),
  path.join(output, "resources", "app", "server", "node_modules", "@prisma", "client"),
  path.join(output, "resources", "app", "server", "node_modules", ".prisma", "client"),
  path.join(output, "resources", "app", "server", "prisma-cli", "node_modules", "prisma", "build", "index.js"),
  path.join(output, "resources", "app", "server", "prisma", "schema.prisma"),
  path.join(output, "resources", "app", "server", "prisma", "migrations", "migration_lock.toml"),
  path.join(output, "resources", "app", "server", "scripts", "desktop-bootstrap.mjs"),
  path.join(output, "resources", "app", "server", "scripts", "prepare-migrations.mjs"),
];
for (const target of checks) await fs.access(target);

// Launch the actual packaged app in a bounded CI smoke mode. The app starts
// its protected local server, confirms the authenticated health probe, then
// exits cleanly. Linux CI needs --no-sandbox because hosted runners do not
// provide Electron's setuid sandbox ownership; this flag is never used by users.
await new Promise((resolve, reject) => {
  const command = platform === "linux" ? "xvfb-run" : renamedBinary;
  const args = platform === "linux" ? ["-a", renamedBinary, "--no-sandbox"] : [];
  const child = spawn(command, args, {
    cwd: output,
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
  child.once("error", (error) => finish(new Error("Packaged Electron app could not launch: " + error.message)));
  child.once("close", (code, signal) => {
    if (code !== 0) {
      finish(new Error("Packaged Electron app smoke test exited with code " + String(code) +
        " and signal " + String(signal) + ".\\n" + (stdout + "\\n" + stderr).slice(-8000)));
      return;
    }
    if (!stdout.includes("TP_DESKTOP_SMOKE_READY")) {
      finish(new Error("Packaged Electron app exited without confirming authenticated server readiness.\\n" +
        (stdout + "\\n" + stderr).slice(-8000)));
      return;
    }
    finish();
  });
  const timeout = setTimeout(() => {
    child.kill();
    finish(new Error("Packaged Electron app did not complete its startup smoke test within 45 seconds.\\n" +
      (stdout + "\\n" + stderr).slice(-8000)));
  }, 45000);
});
console.log("Packaged Electron application startup smoke test passed (authenticated server readiness and clean exit).");
console.log("Unpacked Electron runtime staged at", output);
console.log("This is a CI smoke bundle, not an installer or signed release.");
