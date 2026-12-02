import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const root = path.resolve("release", "installers");
const platform = process.platform;
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tecnico-pro-installer-smoke-"));

function run(command, args, options = {}, timeoutMs = 90000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      child.kill();
      finish(new Error(command + " timed out.\\n" + (stdout + "\\n" + stderr).slice(-8000)));
    }, timeoutMs);
    function finish(error, result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve({ ...result, stdout, stderr });
    }
    child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
    child.once("error", (error) => finish(error));
    child.once("close", (code, signal) => {
      if (code === 0) finish(null, { code, signal });
      else finish(new Error(command + " exited with code " + String(code) + " and signal " + String(signal) + ".\\n" + (stdout + "\\n" + stderr).slice(-8000)));
    });
  });
}

async function findFile(directory, predicate) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isFile() && predicate(entry.name)) return full;
    if (entry.isDirectory()) {
      const nested = await findFile(full, predicate);
      if (nested) return nested;
    }
  }
  return null;
}

async function waitForPathAbsent(filePath, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  let delayMs = 250;
  while (Date.now() < deadline) {
    const exists = await fs.access(filePath).then(() => true).catch(() => false);
    if (!exists) return;
    // Windows may hold recently executed binaries briefly for Defender/indexing.
    // Back off rather than treating a transient sharing violation as uninstall failure.
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    delayMs = Math.min(2000, Math.ceil(delayMs * 1.5));
  }
  const stillExists = await fs.access(filePath).then(() => true).catch(() => false);
  if (stillExists) {
    const parent = path.dirname(filePath);
    const remaining = await fs.readdir(parent).catch((error) => ["<directory unavailable: " + error.code + ">"]);
    throw new Error(
      "Application executable is still present 60 seconds after the NSIS uninstaller completed: " +
      filePath + ". Remaining install-directory entries: " + remaining.join(", ")
    );
  }
}

async function smoke(binary, cwd) {
  const command = platform === "linux" ? "xvfb-run" : binary;
  const args = platform === "linux" ? ["-a", binary, "--no-sandbox"] : [];
  const result = await run(command, args, {
    cwd,
    env: { ...process.env, TP_DESKTOP_SMOKE_TEST: "1" },
  }, 60000);
  if (!result.stdout.includes("TP_DESKTOP_SMOKE_READY")) {
    throw new Error("Installed/extracted app did not confirm authenticated readiness.\\n" +
      (result.stdout + "\\n" + result.stderr).slice(-8000));
  }
}

try {
  if (platform === "win32") {
    const rootEntries = await fs.readdir(root, { withFileTypes: true });
    const installerEntry = rootEntries.find((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".exe") && !entry.name.toLowerCase().includes(".__uninstaller"));
    if (!installerEntry) throw new Error("NSIS installer executable not found.");
    const installer = path.join(root, installerEntry.name);
    const installDir = path.join(temp, "installed");
    await fs.mkdir(installDir, { recursive: true });
    const installLog = path.join(temp, "nsis-install.log");
    console.log("Starting isolated NSIS silent install:", installer);
    try {
      // NSIS /D must remain the final argument. The explicit log captures
      // installer progress if a hosted Windows runner is unusually slow.
      await run(installer, ["/S", "/LOG=" + installLog, "/D=" + installDir], { cwd: path.dirname(installer) }, 300000);
    } catch (error) {
      const installDetails = await fs.readFile(installLog, "utf8").catch(() => "NSIS did not create an installation log.");
      throw new Error(error.message + "\nNSIS installation log (last 12000 chars):\n" + installDetails.slice(-12000));
    }
    console.log("NSIS silent install process completed.");
    const app = await findFile(installDir, (name) => name.toLowerCase() === "técnico pro.exe" || name.toLowerCase() === "tecnico pro.exe");
    if (!app) throw new Error("Installed Técnico Pro executable was not found.");
    await smoke(app, path.dirname(app));
    const uninstaller = await findFile(installDir, (name) => name.toLowerCase().startsWith("uninstall") && name.toLowerCase().endsWith(".exe"));
    if (!uninstaller) throw new Error("NSIS uninstaller was not found in the isolated install directory.");
    const uninstallLog = path.join(temp, "nsis-uninstall.log");
    await run(uninstaller, ["/S", "/LOG=" + uninstallLog], { cwd: installDir }, 120000);
    // NSIS can return before Windows releases/deletes every installed file.
    // Allow Windows security/indexing services time to release the executed binary,
    // then fail with the remaining directory contents if cleanup truly did not occur.
    try {
      await waitForPathAbsent(app);
    } catch (error) {
      const uninstallDetails = await fs.readFile(uninstallLog, "utf8").catch(() => "NSIS did not create an uninstall log.");
      throw new Error(error.message + "\nNSIS uninstall log (last 12000 chars):\n" + uninstallDetails.slice(-12000));
    }
    console.log("NSIS install, authenticated app startup, and silent uninstall smoke test passed.");
  } else if (platform === "linux") {
    const rootEntries = await fs.readdir(root, { withFileTypes: true });
    const appImageEntry = rootEntries.find((entry) => entry.isFile() && entry.name.endsWith(".AppImage"));
    const debEntry = rootEntries.find((entry) => entry.isFile() && entry.name.endsWith(".deb"));
    if (!appImageEntry || !debEntry) throw new Error("Expected AppImage and Debian installer artifacts were not found.");
    const appImage = path.join(root, appImageEntry.name);
    const deb = path.join(root, debEntry.name);

    const appImageDir = path.join(temp, "appimage");
    await fs.mkdir(appImageDir, { recursive: true });
    await run(appImage, ["--appimage-extract"], { cwd: appImageDir }, 120000);
    const appRun = path.join(appImageDir, "squashfs-root", "AppRun");
    await fs.access(appRun);
    await smoke(appRun, path.dirname(appRun));

    const debDir = path.join(temp, "deb");
    await fs.mkdir(debDir, { recursive: true });
    await run("dpkg-deb", ["-x", deb, debDir], {}, 120000);
    const debApp = await findFile(debDir, (name) => name === "tecnico-pro");
    if (!debApp) throw new Error("Técnico Pro executable was not found in the extracted Debian package.");
    await smoke(debApp, path.dirname(debApp));
    console.log("AppImage and Debian package extraction plus authenticated app startup smoke tests passed.");
  } else {
    throw new Error("Unsupported installer smoke-test platform: " + platform);
  }
} finally {
  try {
    await fs.rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  } catch (error) {
    // Windows can briefly retain a handle to the just-uninstalled directory.
    // The runner is ephemeral; do not turn a successful install/start/uninstall
    // assertion into a false failure solely because temp cleanup is delayed.
    if (platform !== "win32" || !["EBUSY", "EPERM", "ENOTEMPTY"].includes(error?.code)) throw error;
    console.warn("Temporary installer smoke directory remains locked after uninstall; hosted runner cleanup will reclaim it:", temp);
  }
}
