import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { runDesktopBootstrap } from "../dist/desktop/app/scripts/desktop-bootstrap.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = path.join(root, "dist", "desktop", "app");
const migrationRoot = path.join(appRoot, "prisma", "migrations");
const failureMigration = path.join(migrationRoot, "99999999999999_ci_forced_failure");
const userDataPath = await mkdtemp(path.join(os.tmpdir(), "tecnico-pro-desktop-integration-"));
const databasePath = path.join(userDataPath, "tecnico-pro.sqlite");
const databaseUrl = "file:" + databasePath.split(path.sep).join("/");
const config = {
  databaseUrl,
  authSecret: "ci-integration-auth-secret-0123456789-abcdef",
  cronSecret: "ci-integration-cron-secret-0123456789-abcdef",
};

const prisma = () => new PrismaClient({ datasources: { db: { url: databaseUrl } } });

try {
  // First launch: empty database receives the versioned migration baseline.
  await runDesktopBootstrap({ appRoot, config, userDataPath, executable: process.execPath });
  let client = prisma();
  let customer;
  try {
    customer = await client.customer.create({ data: { name: "Bootstrap persistence fixture" } });
  } finally {
    await client.$disconnect();
  }

  // Restart: already-applied migrations must be a no-op and data must persist.
  await runDesktopBootstrap({ appRoot, config, userDataPath, executable: process.execPath });
  client = prisma();
  try {
    const persisted = await client.customer.findUnique({ where: { id: customer.id } });
    assert.equal(persisted?.name, "Bootstrap persistence fixture");
  } finally {
    await client.$disconnect();
  }

  // Inject a deliberately invalid next migration. Bootstrap must fail closed,
  // restore the verified pre-migration database, and preserve existing data.
  await mkdir(failureMigration, { recursive: true });
  await writeFile(path.join(failureMigration, "migration.sql"), "THIS IS INTENTIONALLY INVALID SQL;\\n", "utf8");
  await assert.rejects(
    runDesktopBootstrap({ appRoot, config, userDataPath, executable: process.execPath }),
    /database migration failed|migration process failed/i
  );

  client = prisma();
  try {
    const persisted = await client.customer.findUnique({ where: { id: customer.id } });
    assert.equal(persisted?.name, "Bootstrap persistence fixture");
    const integrity = await client.$queryRawUnsafe("PRAGMA integrity_check");
    assert.equal(integrity[0]?.integrity_check, "ok");
    const failedMigration = await client.$queryRawUnsafe(
      'SELECT migration_name FROM "_prisma_migrations" WHERE migration_name = ?',
      "99999999999999_ci_forced_failure"
    );
    assert.equal(failedMigration.length, 0, "failed migration history must be rolled back with the database");
  } finally {
    await client.$disconnect();
  }

  console.log("Desktop bootstrap integration passed: fresh install, restart persistence, migration failure, and verified rollback.");
} finally {
  await rm(failureMigration, { recursive: true, force: true });
  await rm(userDataPath, { recursive: true, force: true });
}
