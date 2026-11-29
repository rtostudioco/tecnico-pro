import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function isAbsoluteSqlitePath(databaseUrl) {
  if (typeof databaseUrl !== "string" || !databaseUrl.startsWith("file:")) return false;
  const raw = databaseUrl.slice(5).split("?")[0];
  if (!raw) return false;
  let decoded;
  try { decoded = decodeURIComponent(raw); } catch { return false; }
  return path.isAbsolute(decoded) || path.win32.isAbsolute(decoded);
}

function resolveSqlitePath(databaseUrl) {
  const raw = decodeURIComponent(databaseUrl.slice(5).split("?")[0]);
  return raw.replaceAll("\\", "/");
}

export function assertDesktopRuntimeConfig(config) {
  const errors = [];
  if (config.host !== "127.0.0.1") errors.push("Desktop server HOSTNAME must be exactly 127.0.0.1.");
  const port = Number(config.port);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) errors.push("Desktop PORT must be an integer between 1024 and 65535.");
  if (!isAbsoluteSqlitePath(config.databaseUrl)) errors.push("Desktop DATABASE_URL must use an absolute SQLite file path.");
  if (typeof config.authSecret !== "string" || config.authSecret.length < 32 || /change.?me|placeholder|example|default/i.test(config.authSecret)) {
    errors.push("Desktop AUTH_SECRET must be a unique, non-placeholder value of at least 32 characters.");
  }
  if (errors.length) {
    const error = new Error("Desktop runtime configuration is unsafe:\n- " + errors.join("\n- "));
    error.code = "DESKTOP_PREFLIGHT_CONFIG";
    throw error;
  }
  return { host: config.host, port, databasePath: resolveSqlitePath(config.databaseUrl) };
}

export function assertStandaloneBuild(appRoot) {
  const standaloneRoot = path.join(appRoot, ".next", "standalone");
  const required = [
    ["Next standalone server", path.join(standaloneRoot, "server.js")],
    ["Next static assets", path.join(appRoot, ".next", "static")],
    ["Public assets", path.join(appRoot, "public")],
  ];
  const missing = required.filter(([, target]) => !fs.existsSync(target)).map(([label]) => label);
  if (missing.length) {
    const error = new Error("Desktop packaging preflight failed. Missing build output: " + missing.join(", ") + ". Run npm run build first.");
    error.code = "DESKTOP_PREFLIGHT_BUILD";
    throw error;
  }
  return { standaloneRoot, checked: required.map(([label]) => label) };
}

function run() {
  const args = process.argv.slice(2);
  const appRoot = path.resolve(args.find((arg) => arg.startsWith("--app-root="))?.slice(11) ?? process.cwd());
  if (args.includes("--build-only")) {
    const result = assertStandaloneBuild(appRoot);
    console.log("Desktop build preflight passed:", result.checked.join(", "));
    return;
  }
  const result = assertDesktopRuntimeConfig({
    host: process.env.HOSTNAME,
    port: process.env.PORT,
    databaseUrl: process.env.DATABASE_URL,
    authSecret: process.env.AUTH_SECRET,
  });
  console.log("Desktop runtime configuration passed. Host:", result.host, "Port:", result.port);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try { run(); }
  catch (error) {
    console.error(error instanceof Error ? error.message : "Desktop preflight failed.");
    process.exitCode = 1;
  }
}
