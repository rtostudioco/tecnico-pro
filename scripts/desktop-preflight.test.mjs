import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assertDesktopRuntimeConfig, assertStandaloneBuild } from "./desktop-preflight.mjs";

test("accepts loopback-only desktop configuration with absolute SQLite path", () => {
  const result = assertDesktopRuntimeConfig({
    host: "127.0.0.1",
    port: "43127",
    databaseUrl: "file:/var/lib/tecnico-pro/data.sqlite",
    authSecret: "unique-test-secret-value-with-32-chars",
  });
  assert.equal(result.host, "127.0.0.1");
  assert.equal(result.port, 43127);
  assert.equal(result.databasePath, "/var/lib/tecnico-pro/data.sqlite");
});

test("rejects a network-bound desktop server", () => {
  assert.throws(() => assertDesktopRuntimeConfig({
    host: "0.0.0.0", port: "43127",
    databaseUrl: "file:/tmp/data.sqlite",
    authSecret: "unique-test-secret-value-with-32-chars",
  }), /127\.0\.0\.1/);
});

test("rejects relative SQLite paths and placeholder secrets", () => {
  assert.throws(() => assertDesktopRuntimeConfig({
    host: "127.0.0.1", port: "43127",
    databaseUrl: "file:./dev.db", authSecret: "change-me",
  }), /absolute SQLite file path/);
});

test("rejects invalid ports", () => {
  assert.throws(() => assertDesktopRuntimeConfig({
    host: "127.0.0.1", port: "80",
    databaseUrl: "file:/tmp/data.sqlite",
    authSecret: "unique-test-secret-value-with-32-chars",
  }), /PORT must be an integer/);
});

test("checks the Next standalone package layout", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tecnico-pro-desktop-"));
  try {
    fs.mkdirSync(path.join(root, ".next", "standalone"), { recursive: true });
    fs.mkdirSync(path.join(root, ".next", "static"), { recursive: true });
    fs.mkdirSync(path.join(root, "public"), { recursive: true });
    fs.writeFileSync(path.join(root, ".next", "standalone", "server.js"), "/* smoke */");
    assert.equal(assertStandaloneBuild(root).checked.length, 3);
    fs.rmSync(path.join(root, "public"), { recursive: true });
    assert.throws(() => assertStandaloneBuild(root), /Public assets/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
