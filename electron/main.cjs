const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const net = require("node:net");
const http = require("node:http");
const crypto = require("node:crypto");
const { createRuntimeConfig } = require("./runtime-config.cjs");
const { secureWindowsSecretFile } = require("./runtime-secrets.cjs");
const { startServerWithPortRetry } = require("./server-launch.cjs");
const { stopChildProcess } = require("./server-lifecycle.cjs");

let serverProcess;
let serverUrl;
let quitInProgress = false;
let quitRequested = false;
let launchInProgress = false;
let shutdownPromise;

function getAppRoot() {
  return app.isPackaged ? path.join(process.resourcesPath, "app", "server") : path.join(__dirname, "..", ".next", "standalone");
}

function platformEnvironment() {
  const names = process.platform === "win32"
    ? ["PATH", "SystemRoot", "WINDIR", "TEMP", "TMP", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "PROGRAMDATA"]
    : ["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "XDG_RUNTIME_DIR"];
  const result = {};
  for (const name of names) {
    if (typeof process.env[name] === "string" && process.env[name].length > 0) result[name] = process.env[name];
  }
  return result;
}

function createServerEnvironment(config) {
  return {
    ...platformEnvironment(),
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: "production",
    HOSTNAME: config.host,
    PORT: String(config.port),
    DATABASE_URL: config.databaseUrl,
    AUTH_SECRET: config.authSecret,
    CRON_SECRET: config.cronSecret,
    TP_DESKTOP_READY_TOKEN: config.readyToken,
    ...(app.isPackaged ? { TP_DESKTOP_RUNTIME: "1" } : {}),
  };
}

async function loadOrCreateSecrets() {
  const secretsFile = path.join(app.getPath("userData"), "runtime-secrets.json");
  await fsp.mkdir(path.dirname(secretsFile), { recursive: true });
  if (fs.existsSync(secretsFile)) secureWindowsSecretFile(secretsFile);
  try {
    const parsed = JSON.parse(await fsp.readFile(secretsFile, "utf8"));
    if (typeof parsed.authSecret === "string" && parsed.authSecret.length >= 32 &&
        typeof parsed.cronSecret === "string" && parsed.cronSecret.length >= 32) {
      if (process.platform !== "win32") await fsp.chmod(secretsFile, 0o600);
      return parsed;
    }
    throw new Error("Stored desktop secrets are invalid. Preserve the file and contact support; do not reset it automatically.");
  } catch (error) {
    if (error && error.code !== "ENOENT") throw error;
  }
  const secrets = { authSecret: crypto.randomBytes(48).toString("base64url"), cronSecret: crypto.randomBytes(48).toString("base64url") };
  const handle = await fsp.open(secretsFile, "wx", 0o600);
  try {
    await handle.writeFile(JSON.stringify(secrets, null, 2) + "\n", "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  if (process.platform !== "win32") await fsp.chmod(secretsFile, 0o600);
  else secureWindowsSecretFile(secretsFile);
  return secrets;
}

function reserveLoopbackPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = address && typeof address === "object" ? address.port : 0;
      server.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

function requestReady(url, readyToken) {
  return new Promise((resolve) => {
    const request = http.get(url + "/api/health", {
      headers: { "x-tp-desktop-ready": readyToken },
    }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => {
        try {
          const payload = JSON.parse(body);
          resolve(response.statusCode === 200 &&
            payload.status === "ok" && payload.application === "tecnico-pro");
        } catch {
          resolve(false);
        }
      });
    });
    request.setTimeout(1200, () => request.destroy());
    request.on("error", () => resolve(false));
  });
}

async function waitForServer(url, child, readyToken, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let spawnError;
  child.once("error", (error) => { spawnError = error; });
  while (Date.now() < deadline) {
    if (spawnError) throw new Error("Could not launch the local Técnico Pro server: " + spawnError.message);
    if (child.exitCode !== null || child.signalCode !== null) throw new Error("The local Técnico Pro server stopped before becoming ready.");
    if (await requestReady(url, readyToken)) {
      if (child.exitCode !== null || child.signalCode !== null) {
        throw new Error("The local Técnico Pro server exited during its readiness check.");
      }
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("The local Técnico Pro server did not become ready within 30 seconds.");
}

function runDatabaseBootstrap(appRoot, config) {
  if (!app.isPackaged) return Promise.resolve();
  const bootstrapFile = path.join(appRoot, "scripts", "desktop-bootstrap.mjs");
  if (!fs.existsSync(bootstrapFile)) {
    return Promise.reject(new Error("Packaged database bootstrap script was not found. Refusing to start the desktop server without migration protection."));
  }
  const childEnv = {
    ...platformEnvironment(),
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: "production",
    DATABASE_URL: config.databaseUrl,
    AUTH_SECRET: config.authSecret,
    CRON_SECRET: config.cronSecret,
    TP_USER_DATA: app.getPath("userData"),
    TP_BACKUP_DIR: path.join(app.getPath("userData"), "backups"),
  };
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bootstrapFile], {
      cwd: appRoot,
      env: childEnv,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stderr = "";
    child.stdout.on("data", (chunk) => console.log("[Técnico Pro bootstrap]", chunk.toString().trimEnd()));
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      console.error("[Técnico Pro bootstrap]", chunk.toString().trimEnd());
    });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error("Database preparation failed (exit " + String(code) + ", signal " + String(signal) + "). " + stderr.slice(-4000)));
    });
  });
}

function startServer(appRoot, config) {
  const serverFile = path.join(appRoot, "server.js");
  if (!fs.existsSync(serverFile)) throw new Error("Packaged Next.js server.js was not found: " + serverFile);
  return spawn(process.execPath, [serverFile], {
    cwd: appRoot,
    env: createServerEnvironment(config),
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
}

function createWindow(url) {
  const window = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1080, minHeight: 700,
    show: false, backgroundColor: "#09090d", autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      webSecurity: true, allowRunningInsecureContent: false,
    },
  });
  const trustedOrigin = new URL(url).origin;
  window.webContents.setWindowOpenHandler(({ url: target }) => {
    try {
      const parsed = new URL(target);
      if (parsed.protocol === "https:" || parsed.protocol === "mailto:") {
        dialog.showMessageBox(window, {
          type: "question",
          buttons: ["Open link", "Cancel"],
          defaultId: 1,
          cancelId: 1,
          message: "Open this link outside Técnico Pro?",
          detail: target,
        }).then(({ response }) => {
          if (response === 0) return shell.openExternal(target);
        }).catch(() => undefined);
      }
    } catch {}
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, target) => {
    try { if (new URL(target).origin !== trustedOrigin) event.preventDefault(); }
    catch { event.preventDefault(); }
  });
  window.once("ready-to-show", () => window.show());
  window.loadURL(url);
  return window;
}

async function launch() {
  launchInProgress = true;
  try {
    const appRoot = getAppRoot();
    const secrets = await loadOrCreateSecrets();
    const port = await reserveLoopbackPort();
    const config = {
      ...createRuntimeConfig({ userDataPath: app.getPath("userData"), port, ...secrets }),
      readyToken: crypto.randomBytes(32).toString("hex"),
    };
    // Database bootstrap runs once; port retries only relaunch the local HTTP server.
    await runDatabaseBootstrap(appRoot, config);
    if (quitRequested) return;
    const launched = await startServerWithPortRetry({
      initialConfig: config,
      reservePort: reserveLoopbackPort,
      startServer: (attemptConfig) => startServer(appRoot, attemptConfig),
      waitForServer,
      maxAttempts: 3,
      onOutput: (stream, chunk) => {
        const message = chunk.toString().trimEnd();
        if (stream === "stdout") console.log("[Técnico Pro]", message);
        else console.error("[Técnico Pro]", message);
      },
    });
    serverProcess = launched.child;
    serverUrl = launched.url;
    if (process.env.TP_DESKTOP_SMOKE_TEST === "1") {
      console.log("TP_DESKTOP_SMOKE_READY");
      app.quit();
    } else if (quitRequested) app.quit();
    else createWindow(serverUrl);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start Técnico Pro.";
    if (process.env.TP_DESKTOP_SMOKE_TEST === "1") {
      console.error("[Técnico Pro smoke test] Startup failed:", message);
      app.exit(1);
    } else {
      await dialog.showMessageBox({ type: "error", title: "Técnico Pro — Startup error", message });
      app.quit();
    }
  } finally {
    launchInProgress = false;
    if (quitRequested) app.quit();
  }
}

app.requestSingleInstanceLock();
if (!app.hasSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window) { if (window.isMinimized()) window.restore(); window.focus(); }
  });
  app.whenReady().then(launch);
}
app.on("before-quit", (event) => {
  if (quitInProgress) return;
  if (launchInProgress) {
    quitRequested = true;
    event.preventDefault();
    return;
  }
  if (!serverProcess || serverProcess.exitCode !== null || serverProcess.signalCode !== null) {
    quitInProgress = true;
    return;
  }

  event.preventDefault();
  if (shutdownPromise) return;
  shutdownPromise = stopChildProcess(serverProcess, {
    gracePeriodMs: 5000,
    forcePeriodMs: 2000,
  }).then((result) => {
    if (result.forced) console.warn("[Técnico Pro] Local server required forced shutdown.");
  }).catch((error) => {
    console.error("[Técnico Pro] Local server shutdown failed:", error);
  }).finally(() => {
    quitInProgress = true;
    app.quit();
  });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverUrl && serverProcess &&
      serverProcess.exitCode === null && serverProcess.signalCode === null) createWindow(serverUrl);
});
