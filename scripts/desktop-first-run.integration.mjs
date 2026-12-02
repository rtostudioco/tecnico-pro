import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { runDesktopBootstrap } from "../dist/desktop/app/scripts/desktop-bootstrap.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = path.join(root, "dist", "desktop", "app");
const userDataPath = await mkdtemp(path.join(os.tmpdir(), "tecnico-pro-first-run-"));
const databasePath = path.join(userDataPath, "tecnico-pro.sqlite");
const databaseUrl = "file:" + databasePath.split(path.sep).join("/");
const authSecret = "ci-first-run-auth-secret-0123456789-abcdef";
const cronSecret = "ci-first-run-cron-secret-0123456789-abcdef";
let child;
let output = "";
let port;

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const selected = address && typeof address === "object" ? address.port : 0;
      server.close((error) => error ? reject(error) : resolve(selected));
    });
  });
}

async function waitForHttp(url, expectedStatus, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    if (child?.exitCode !== null && child?.exitCode !== undefined) {
      throw new Error("Standalone server exited early (" + child.exitCode + "). " + output.slice(-6000));
    }
    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.status === expectedStatus) return response;
      lastError = new Error("Expected HTTP " + expectedStatus + " but received " + response.status);
      if (response.status >= 400) throw lastError;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for " + url + ". " + String(lastError ?? "") + "\n" + output.slice(-6000));
}

async function startServer(desktopRuntime) {
  port = await reservePort();
  const env = {
    ...process.env,
    NODE_ENV: "production",
    HOSTNAME: "127.0.0.1",
    PORT: String(port),
    DATABASE_URL: databaseUrl,
    AUTH_SECRET: authSecret,
    CRON_SECRET: cronSecret,
  };
  delete env.TP_DESKTOP_RUNTIME;
  if (desktopRuntime) env.TP_DESKTOP_RUNTIME = "1";
  child = spawn(process.execPath, [path.join(appRoot, "server.js")], {
    cwd: appRoot,
    env,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (chunk) => { output += chunk.toString(); });
  child.stderr.on("data", (chunk) => { output += chunk.toString(); });
  const base = "http://127.0.0.1:" + port;
  // Wait for the HTTP server itself, not an application route whose expected
  // redirect is the subject of this test. This keeps startup readiness and
  // first-run behavior as separate assertions and preserves useful failures.
  await waitForHttp(base + "/api/health", 200);
  return base;
}

async function stopServer() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const current = child;
  current.kill();
  await Promise.race([
    new Promise((resolve) => current.once("close", resolve)),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ]);
  if (current.exitCode === null && current.signalCode === null) current.kill("SIGKILL");
  child = undefined;
}

try {
  await runDesktopBootstrap({
    appRoot,
    config: { databaseUrl, authSecret, cronSecret },
    userDataPath,
    executable: process.execPath,
  });

  const preflightPrisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  try {
    const preexistingAdmins = await preflightPrisma.user.count({ where: { role: "ADMIN", passwordHash: { not: null } } });
    assert.equal(preexistingAdmins, 0, "fresh desktop database must not contain an administrator before first-run setup");
  } finally {
    await preflightPrisma.$disconnect();
  }

  const base = await startServer(true);
  const runtimeProbe = await fetch(base + "/api/auth/bootstrap", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({}),
  });
  assert.equal(runtimeProbe.status, 400,
    "desktop runtime flag must reach the standalone server (bootstrap endpoint returned " + runtimeProbe.status + ")");
  const loginBeforeSetup = await fetch(base + "/login", {
    redirect: "manual",
    headers: { accept: "text/html" },
  });
  const loginBeforeSetupBody = await loginBeforeSetup.clone().text();
  assert.equal(
    loginBeforeSetup.status,
    307,
    "fresh packaged desktop login must redirect to setup (runtime probe=" + runtimeProbe.status + "; response=" + loginBeforeSetupBody.slice(0, 1200) + ")",
  );
  assert.equal(new URL(loginBeforeSetup.headers.get("location"), base).pathname, "/setup");
  const setupPage = await fetch(base + "/setup");
  assert.equal(setupPage.status, 200, "first-run setup page must render");
  const setupHtml = await setupPage.text();
  assert.match(setupHtml, /INITIAL ADMINISTRATOR/, "fresh installations must default to English (US)");
  assert.match(setupHtml, />ES<\/button>/, "first-run setup must offer Spanish as an alternate language");
  assert.match(setupHtml, /aria-pressed="true"[^>]*>EN<\/button>/, "English must be selected by default on a fresh installation");

  const payload = {
    name: "CI First Run Administrator",
    email: "first-run-admin@example.invalid",
    password: "CI-First-Run-Password!2026",
  };
  const submit = () => fetch(base + "/api/auth/bootstrap", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify(payload),
  });
  const created = await submit();
  assert.equal(created.status, 201, "first administrator setup must succeed");
  const bootstrapCookie = created.headers.get("set-cookie") ?? "";
  assert.match(bootstrapCookie, /tp_session=/, "first-run setup must establish an authenticated session");
  assert.match(bootstrapCookie, /HttpOnly/i, "first-run session cookie must be HttpOnly");
  assert.doesNotMatch(bootstrapCookie, /;\s*Secure(?:;|$)/i, "desktop loopback session cookie must not require HTTPS");
  const sessionToken = bootstrapCookie.match(/tp_session=([^;]+)/)?.[1];
  assert.ok(sessionToken, "first-run session token must be present in the response cookie");

  const firstSession = await fetch(base + "/api/auth/session", {
    headers: { cookie: "tp_session=" + sessionToken },
  });
  assert.equal(firstSession.status, 200, "administrator must be authenticated immediately after setup");
  assert.equal((await firstSession.json()).user.email, payload.email);
  const repeated = await submit();
  assert.equal(repeated.status, 409, "administrator setup must reject repeated submissions");

  const loginAfterSetup = await fetch(base + "/login", { redirect: "manual" });
  assert.equal(loginAfterSetup.status, 200, "login must remain available after administrator setup");

  const authenticated = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({ email: payload.email, password: payload.password }),
  });
  assert.equal(authenticated.status, 200, "the newly created administrator must be able to authenticate");
  const loginCookie = authenticated.headers.get("set-cookie") ?? "";
  assert.match(loginCookie, /tp_session=/);
  assert.match(loginCookie, /HttpOnly/i, "login session cookie must be HttpOnly");
  assert.doesNotMatch(loginCookie, /;\s*Secure(?:;|$)/i, "desktop login cookie must work over the local HTTP loopback origin");

  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  try {
    const admin = await prisma.user.findUnique({ where: { email: payload.email } });
    assert.ok(admin, "first-run administrator must be persisted");
    assert.equal(admin.role, "ADMIN");
    assert.equal(admin.active, true);
    assert.match(admin.passwordHash ?? "", /^scrypt\$32768\$8\$1\$/);
    const audit = await prisma.auditLog.findFirst({
      where: { action: "INITIAL_ADMIN_BOOTSTRAPPED", targetId: admin.id },
    });
    assert.ok(audit, "first-run administrator creation must be audited");
    const claim = await prisma.authAttempt.findUnique({
      where: { key: "system:desktop-initial-admin-bootstrap" },
    });
    assert.ok(claim, "one-time bootstrap claim must persist");
  } finally {
    await prisma.$disconnect();
  }
  await stopServer();

  const restartedBase = await startServer(true);
  const persistedSession = await fetch(restartedBase + "/api/auth/session", {
    headers: { cookie: "tp_session=" + sessionToken },
  });
  assert.equal(persistedSession.status, 200, "first-run session must survive an application restart");
  assert.equal((await persistedSession.json()).user.email, payload.email);
  await stopServer();

  const webBase = await startServer(false);
  const disabled = await fetch(webBase + "/api/auth/bootstrap", {
    method: "POST",
    headers: { "content-type": "application/json", origin: webBase },
    body: JSON.stringify(payload),
  });
  assert.equal(disabled.status, 404, "first-run API must be disabled outside packaged desktop runtime");
  const webSetup = await fetch(webBase + "/setup", { redirect: "manual" });
  assert.equal(webSetup.status, 307, "setup page must redirect outside packaged desktop runtime");

  console.log("Desktop first-run integration passed: fresh setup, automatic HttpOnly admin session, session persistence after restart, persisted admin, audit event, one-time rejection, and web-runtime denial.");
} finally {
  await stopServer();
  await rm(userDataPath, { recursive: true, force: true });
}
