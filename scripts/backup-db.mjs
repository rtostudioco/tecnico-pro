import { PrismaClient } from "@prisma/client";
import { createDatabaseBackup } from "./lib/database.mjs";

const prisma = new PrismaClient();

try {
  const { backupFile, metadata } = await createDatabaseBackup(prisma);
  console.log("SQLite backup created.");
  console.log("File: " + backupFile);
  console.log("Size: " + metadata.sizeBytes + " bytes");
  console.log("SHA-256: " + metadata.sha256);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Database backup failed.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
