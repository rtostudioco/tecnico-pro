import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { createDatabaseBackup } from "./lib/database.mjs";

const backupDirectory = path.resolve("ci-backups");
const email = `backup-smoke-${randomUUID()}@example.test`;
let backupFile;

async function main() {
  const prisma = new PrismaClient();
  let user;
  try {
    user = await prisma.user.create({
      data: { name: "Backup Smoke Test", email, role: "TECHNICIAN", active: true },
      select: { id: true },
    });
  } finally {
    // createDatabaseBackup owns the connection lifecycle after this point.
  }
  const backup = await createDatabaseBackup(prisma, backupDirectory);
  backupFile = backup.backupFile;

  const changed = new PrismaClient();
  try { await changed.user.delete({ where: { id: user.id } }); }
  finally { await changed.$disconnect(); }

  const restore = spawnSync(process.execPath, [
    "--env-file-if-exists=.env",
    "scripts/restore-db.mjs",
    backupFile,
    "--confirm",
  ], { env: { ...process.env, TP_BACKUP_DIR: backupDirectory }, stdio: "inherit" });
  if (restore.status !== 0) throw new Error("Database restore smoke test failed.");

  const verified = new PrismaClient();
  try {
    const restoredUser = await verified.user.findUnique({ where: { email } });
    if (!restoredUser) throw new Error("The backup restore did not recover the pre-backup test record.");
    await verified.user.delete({ where: { id: restoredUser.id } });
  } finally {
    await verified.$disconnect();
  }
  console.log("SQLite backup/restore smoke test passed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "SQLite smoke test failed.");
  process.exitCode = 1;
}).finally(async () => {
  await rm(backupDirectory, { recursive: true, force: true });
});
