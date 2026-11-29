import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export async function getDatabaseFile(prisma) {
  const rows = await prisma.$queryRawUnsafe("PRAGMA database_list");
  const main = rows.find((row) => row.name === "main");
  if (!main?.file) throw new Error("Could not resolve the active SQLite database file.");
  return path.resolve(main.file);
}

export async function assertDatabaseIntegrity(prisma) {
  const rows = await prisma.$queryRawUnsafe("PRAGMA integrity_check");
  const result = rows[0]?.integrity_check;
  if (result !== "ok") throw new Error("SQLite integrity check failed: " + String(result ?? "unknown result"));
}

export async function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

export async function createDatabaseBackup(prisma, backupDirectory = process.env.TP_BACKUP_DIR || "backups") {
  let disconnected = false;
  try {
    const databaseFile = await getDatabaseFile(prisma);
    await assertDatabaseIntegrity(prisma);
    const checkpoint = await prisma.$queryRawUnsafe("PRAGMA wal_checkpoint(TRUNCATE)");
    if (checkpoint[0]?.busy > 0) throw new Error("SQLite WAL checkpoint is busy. Stop other writers and retry.");
    await prisma.$disconnect();
    disconnected = true;

    const directory = path.resolve(backupDirectory);
    await mkdir(directory, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFile = path.join(directory, `tecnico-pro-${timestamp}-${randomUUID()}.sqlite`);
    await copyFile(databaseFile, backupFile);
    const fileStats = await stat(backupFile);
    const metadata = {
      product: "Técnico Pro",
      createdAt: new Date().toISOString(),
      sourceDatabase: path.basename(databaseFile),
      backupFile: path.basename(backupFile),
      sizeBytes: fileStats.size,
      sha256: await sha256File(backupFile),
    };
    await writeFile(backupFile + ".json", JSON.stringify(metadata, null, 2) + "\n", { flag: "wx" });
    return { backupFile, metadata };
  } finally {
    if (!disconnected) await prisma.$disconnect().catch(() => undefined);
  }
}
