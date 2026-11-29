const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { sqliteFileUrl, createRuntimeConfig } = require("./runtime-config.cjs");

test("creates a loopback runtime config with a per-user absolute SQLite path", () => {
  const config = createRuntimeConfig({
    userDataPath: path.resolve("user-data"),
    port: 43127,
    authSecret: "a".repeat(48),
    cronSecret: "b".repeat(48),
  });
  assert.equal(config.host, "127.0.0.1");
  assert.equal(config.port, 43127);
  assert.equal(config.databasePath, path.join(path.resolve("user-data"), "tecnico-pro.sqlite"));
  assert.match(config.databaseUrl, /^file:/);
});

test("rejects invalid ports and weak secrets", () => {
  const base = { userDataPath: path.resolve("user-data"), port: 43127, authSecret: "a".repeat(48), cronSecret: "b".repeat(48) };
  assert.throws(() => createRuntimeConfig({ ...base, port: 80 }), /port must be between/);
  assert.throws(() => createRuntimeConfig({ ...base, authSecret: "change-me" }), /AUTH_SECRET/);
});

test("normalizes Windows absolute SQLite paths", () => {
  const result = sqliteFileUrl("C:\\Users\\Test\\AppData\\tecnico-pro.sqlite", path.win32);
  assert.equal(result, "file:C:/Users/Test/AppData/tecnico-pro.sqlite");
});
