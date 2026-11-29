import { PrismaClient } from "@prisma/client";
import { copyFile, access, rm, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { assertDatabaseIntegrity, createDatabaseBackup, getDatabaseFile, sha256File } from "./lib/database.mjs";

const sourceArgument = process.argv.slice(2).find((value) => !value.startsWith("--"));
const confirmed = process.argv.includes("--confirm");

async function main() {
  if (!sourceArgument || !confirmed) {
    throw new Error("Usage: npm run db:restore -- <backup-file.sqlite> --confirm");
  }
  const source = path.resolve(sourceArgument);
  await access(source);
  const sourceStats = await stat(source);
  if (!sourceStats.isFile() || sourceStats.size === 0) throw new Error("The selected backup file is empty or invalid.");

  const sidecar = source + ".json";
  try {
    await access(sidecar);
    const metadata = JSON.parse(await readFile(sidecar, "utf8"));
    const actualHash = await sha256File(source);
    if (metadata.sha256 !== actualHash) throw new Error("Backup SHA-256 does not match its metadata. Restore cancelled.");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      // Raw SQLite files without a Técnico Pro sidecar are accepted after integrity validation.
    } else {
      throw error;
    }
  }

  // Prisma resolves SQLite file: paths relative to prisma/schema.prisma.
  // A relative forward-slash path works consistently on Windows and POSIX.
  const schemaDirectory = path.resolve("prisma");
  const relativeSource = path.relative(schemaDirectory, source).split(path.sep).join("/");
  const validator = new PrismaClient({ datasources: { db: { url: `file:${relativeSource}` } } });
  try { await assertDatabaseIntegrity(validator); }
  finally { await validator.$disconnect(); }

  const current = new PrismaClient();
  let target;
  try {
    target = await getDatabaseFile(current);
  } catch (error) {
    await current.$disconnect();
    throw error;
  }
  if (source === target) {
    await current.$disconnect();
    throw new Error("The backup file cannot be the active database.");
  }
  const safetyBackup = await createDatabaseBackup(current);
  await rm(target + "-wal", { force: true });
  await rm(target + "-shm", { force: true });
  await rm(target + "-journal", { force: true });

  try {
    await copyFile(source, target);
    const restored = new PrismaClient();
    try { await assertDatabaseIntegrity(restored); }
    finally { await restored.$disconnect(); }
  } catch (error) {
    await copyFile(safetyBackup.backupFile, target);
    throw new Error("Restore validation failed. The pre-restore database was put back from " + safetyBackup.backupFile + ". " + (error instanceof Error ? error.message : ""));
  }

  console.log("Database restored and integrity-checked.");
  console.log("Restored from: " + source);
  console.log("Pre-restore safety copy: " + safetyBackup.backupFile);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Database restore failed.");
  process.exitCode = 1;
});
