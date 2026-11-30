import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { assertDatabaseIntegrity, createDatabaseBackup } from "./lib/database.mjs";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = "0001_baseline";
const EXPECTED_COLUMNS = {
  User: ["id","name","email","passwordHash","passwordUpdatedAt","role","active","createdAt","updatedAt"],
  Customer: ["id","name","email","phone","company","active","createdAt","updatedAt"],
  Asset: ["id","name","assetTag","category","manufacturer","model","serialNumber","status","customerId","createdAt","updatedAt"],
  MaintenanceRecord: ["id","assetId","title","description","performedAt","nextDueAt","performedBy","cost","createdAt"],
  Ticket: ["id","code","subject","description","status","priority","customerId","assetId","assigneeId","createdAt","updatedAt","firstResponseAt","resolvedAt","responseDueAt","resolutionDueAt"],
  Observation: ["id","content","visibility","ticketId","authorId","createdAt"],
  UserSession: ["id","tokenHash","userId","expiresAt","createdAt","lastSeenAt","userAgent"],
  AuthAttempt: ["key","failures","windowStartedAt","blockedUntil","updatedAt"],
  AuditLog: ["id","actorId","action","targetType","targetId","ipHash","metadata","createdAt"],
  WorkOrder: ["id","code","title","description","type","status","ticketId","assetId","assigneeId","createdById","scheduledAt","dueAt","completedAt","createdAt","updatedAt"],
  KnowledgeArticle: ["id","slug","title","summary","content","category","tags","status","authorId","publishedAt","createdAt","updatedAt"],
  Notification: ["id","userId","type","title","message","link","dedupeKey","readAt","createdAt"],
};

export function compareLegacySchema(actualTables, actualColumns) {
  const expectedNames = Object.keys(EXPECTED_COLUMNS).sort();
  const actualNames = actualTables.filter((name) => name !== "_prisma_migrations").sort();
  if (actualNames.length !== expectedNames.length || actualNames.some((name, index) => name !== expectedNames[index])) {
    return { compatible: false, reason: "The existing database table set does not match the Técnico Pro baseline." };
  }
  for (const [table, expected] of Object.entries(EXPECTED_COLUMNS)) {
    const actual = [...(actualColumns[table] ?? [])].sort();
    const wanted = [...expected].sort();
    if (actual.length !== wanted.length || actual.some((column, index) => column !== wanted[index])) {
      return { compatible: false, reason: "The existing " + table + " table has a different column layout." };
    }
  }
  return { compatible: true };
}

async function inspectDatabase(prisma) {
  const tables = await prisma.$queryRawUnsafe(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );
  const names = tables.map((row) => row.name);
  const columns = {};
  for (const table of Object.keys(EXPECTED_COLUMNS)) {
    if (names.includes(table)) {
      const rows = await prisma.$queryRawUnsafe('PRAGMA table_info("' + table + '")');
      columns[table] = rows.map((row) => row.name);
    }
  }
  let appliedMigrations = [];
  if (names.includes("_prisma_migrations")) {
    const rows = await prisma.$queryRawUnsafe(
      'SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL'
    );
    appliedMigrations = rows.map((row) => row.migration_name);
  }
  return { names, columns, appliedMigrations };
}

function runPrisma(args) {
  const require = createRequire(import.meta.url);
  const prismaCli = process.env.PRISMA_CLI_PATH || require.resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prismaCli, ...args], { cwd: PROJECT_ROOT, stdio: "inherit", env: process.env });
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required before preparing migrations.");
  const prisma = new PrismaClient();
  let inspection;
  try {
    await assertDatabaseIntegrity(prisma);
    inspection = await inspectDatabase(prisma);
  } finally {
    await prisma.$disconnect();
  }

  const userTables = inspection.names.filter((name) => name !== "_prisma_migrations");
  const baselineApplied = inspection.appliedMigrations.includes(BASELINE);

  if (inspection.names.includes("_prisma_migrations") && userTables.length > 0 && !baselineApplied && inspection.appliedMigrations.length === 0) {
    throw new Error("Migration history exists without an applied baseline. No database changes were made; inspect migration history before continuing.");
  }

  if (!inspection.names.includes("_prisma_migrations") && userTables.length > 0) {
    const comparison = compareLegacySchema(userTables, inspection.columns);
    if (!comparison.compatible) {
      throw new Error(comparison.reason + " No migration or schema changes were made. Create and verify a backup, then resolve the schema drift manually.");
    }
    if (process.env.TP_DESKTOP_BOOTSTRAP !== "1") {
      const backupClient = new PrismaClient();
      const backup = await createDatabaseBackup(backupClient, process.env.TP_BACKUP_DIR || "backups");
      console.log("Verified pre-baseline backup:", backup.backupFile);
    } else {
      console.log("Using the verified pre-migration backup created by the Electron desktop bootstrap.");
    }
    runPrisma(["migrate", "resolve", "--applied", BASELINE]);
    console.log("Existing database marked as baseline; its tables and records were not recreated.");
  } else if (userTables.length === 0) {
    console.log("No application tables found; the versioned baseline will create a fresh database.");
  }

  runPrisma(["migrate", "deploy"]);
  console.log("Prisma migration deployment completed.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "Database migration preparation failed.");
    process.exitCode = 1;
  });
}
