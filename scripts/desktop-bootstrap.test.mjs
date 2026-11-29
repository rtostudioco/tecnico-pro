import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDesktopChildEnvironment, restoreDatabaseFromBackup } from "./desktop-bootstrap.mjs";

test("desktop child environment allowlists OS variables and explicit runtime secrets", () => {
  const isWindows = process.platform === "win32";
  const platformKey = isWindows ? "SystemRoot" : "HOME";
  const platformValue = isWindows ? "C:\\Windows" : "/home/test";
  const source = {
    PATH: isWindows ? "C:\\Windows\\System32" : "/usr/bin",
    [platformKey]: platformValue,
    DATABASE_URL: "file:untrusted.db",
    AUTH_SECRET: "inherited-secret",
    NODE_OPTIONS: "--require ./unexpected.js",
    AWS_SECRET_ACCESS_KEY: "must-not-leak",
    CUSTOM_PARENT_VALUE: "must-not-leak",
  };
  const env = createDesktopChildEnvironment(source, {
    NODE_ENV: "production",
    HOSTNAME: "127.0.0.1",
    PORT: "43123",
    DATABASE_URL: "file:/data/tecnico-pro.sqlite",
    AUTH_SECRET: "installation-auth-secret",
    CRON_SECRET: "installation-cron-secret",
    TP_USER_DATA: "/data/user",
    TP_BACKUP_DIR: "/data/user/backups",
  });

  assert.equal(env.PATH, source.PATH);
  assert.equal(env[platformKey], platformValue);
  assert.equal(env.DATABASE_URL, "file:/data/tecnico-pro.sqlite");
  assert.equal(env.AUTH_SECRET, "installation-auth-secret");
  assert.equal(env.CRON_SECRET, "installation-cron-secret");
  assert.equal(env.TP_USER_DATA, "/data/user");
  assert.equal(env.ELECTRON_RUN_AS_NODE, "1");
  assert.equal("NODE_OPTIONS" in env, false);
  assert.equal("AWS_SECRET_ACCESS_KEY" in env, false);
  assert.equal("CUSTOM_PARENT_VALUE" in env, false);
});

test("rollback atomically replaces the failed database and removes SQLite sidecars", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tecnico-pro-rollback-"));
  const database = path.join(directory, "tecnico-pro.sqlite");
  const backup = path.join(directory, "backup.sqlite");
  try {
    await writeFile(database, "partially-migrated-database");
    await writeFile(backup, "verified-pre-migration-database");
    await writeFile(database + "-wal", "stale-wal");
    await writeFile(database + "-shm", "stale-shm");
    await restoreDatabaseFromBackup(backup, database);
    assert.equal(await readFile(database, "utf8"), "verified-pre-migration-database");
    await assert.rejects(readFile(database + "-wal"));
    await assert.rejects(readFile(database + "-shm"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rollback can restore a database when the target file is missing", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tecnico-pro-rollback-missing-"));
  const database = path.join(directory, "tecnico-pro.sqlite");
  const backup = path.join(directory, "backup.sqlite");
  try {
    await writeFile(backup, "known-good-database");
    await restoreDatabaseFromBackup(backup, database);
    assert.equal(await readFile(database, "utf8"), "known-good-database");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
