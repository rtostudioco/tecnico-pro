import { PrismaClient } from "@prisma/client";
import { copyFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createDatabaseBackup, getDatabaseFile, assertDatabaseIntegrity, sha256File } from "./lib/database.mjs";

const PLATFORM_ENV = process.platform === "win32"
  ? ["PATH", "SystemRoot", "WINDIR", "TEMP", "TMP", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "PROGRAMDATA"]
  : ["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "XDG_RUNTIME_DIR"];

export function createDesktopChildEnvironment(source = process.env, config = {}) {
  const result = {};
  for (const key of PLATFORM_ENV) {
    if (typeof source[key] === "string" && source[key].length > 0) result[key] = source[key];
  }
  for (const key of ["NODE_ENV", "HOSTNAME", "PORT", "DATABASE_URL", "AUTH_SECRET", "CRON_SECRET", "TP_BACKUP_DIR", "TP_USER_DATA", "TP_DESKTOP_BOOTSTRAP", "PRISMA_CLI_PATH"]) {
    if (typeof config[key] === "string") result[key] = config[key];
  }
  result.ELECTRON_RUN_AS_NODE = "1";
  return result;
}

export async function restoreDatabaseFromBackup(backupFile, databaseFile) {
  const target = path.resolve(databaseFile);
  const temporary = target + ".rollback-" + process.pid + ".tmp";
  const displaced = target + ".failed-" + process.pid;
  await copyFile(backupFile, temporary);
  await rm(target + "-wal", { force: true });
  await rm(target + "-shm", { force: true });
  await rm(target + "-journal", { force: true });

  let displacedOriginal = false;
  try {
    try {
      await rename(target, displaced);
      displacedOriginal = true;
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code !== "ENOENT") throw error;
    }
    await rename(temporary, target);
    if (displacedOriginal) await rm(displaced, { force: true });
  } catch (error) {
    await rm(temporary, { force: true });
    if (displacedOriginal) {
      await rm(target, { force: true });
      await rename(displaced, target);
    }
    throw error;
  }
}

function runProcess(executable, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, options);
    let stderr = "";
    child.stdout?.on("data", (chunk) => process.stdout.write(chunk));
    child.stderr?.on("data", (chunk) => {
      stderr += chunk.toString();
      process.stderr.write(chunk);
    });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error("Database migration process failed (exit " + String(code) + ", signal " + String(signal) + "). " + stderr.slice(-4000)));
    });
  });
}

export async function runDesktopBootstrap({ appRoot, config, userDataPath, executable = process.execPath }) {
  if (!config?.databaseUrl || !config?.authSecret || !config?.cronSecret) {
    throw new Error("Desktop database bootstrap received an incomplete runtime configuration.");
  }
  const migrationScript = path.join(appRoot, "scripts", "prepare-migrations.mjs");
  const backupDirectory = path.join(userDataPath, "backups");
  const prisma = new PrismaClient({ datasources: { db: { url: config.databaseUrl } } });
  let databaseFile;
  let backup;
  try {
    databaseFile = await getDatabaseFile(prisma);
    await assertDatabaseIntegrity(prisma);
    backup = await createDatabaseBackup(prisma, backupDirectory);
  } catch (error) {
    await prisma.$disconnect().catch(() => undefined);
    throw new Error("Could not create a verified pre-migration database backup. Startup was stopped without applying migrations. " + (error instanceof Error ? error.message : ""));
  }

  const childEnv = createDesktopChildEnvironment(process.env, {
    NODE_ENV: "production",
    HOSTNAME: "127.0.0.1",
    DATABASE_URL: config.databaseUrl,
    AUTH_SECRET: config.authSecret,
    CRON_SECRET: config.cronSecret,
    TP_BACKUP_DIR: backupDirectory,
    TP_USER_DATA: userDataPath,
    TP_DESKTOP_BOOTSTRAP: "1",
    PRISMA_CLI_PATH: path.join(appRoot, "prisma-cli", "node_modules", "prisma", "build", "index.js"),
  });

  try {
    await runProcess(executable, [migrationScript], {
      cwd: appRoot,
      env: childEnv,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    console.log("[Técnico Pro] Database migrations completed. Pre-migration backup:", backup.backupFile);
  } catch (migrationError) {
    try {
      if (!backup?.backupFile || !databaseFile) throw new Error("The pre-migration backup reference is missing.");
      const backupHash = await sha256File(backup.backupFile);
      if (backupHash !== backup.metadata.sha256) throw new Error("The pre-migration backup failed SHA-256 verification.");
      await restoreDatabaseFromBackup(backup.backupFile, databaseFile);
      const verification = new PrismaClient({ datasources: { db: { url: config.databaseUrl } } });
      try {
        await assertDatabaseIntegrity(verification);
      } finally {
        await verification.$disconnect();
      }
    } catch (rollbackError) {
      throw new Error(
        "CRITICAL: database migration failed and automatic rollback could not be verified. Preserve the backup at " +
        String(backup?.backupFile ?? "unknown") + ". Migration error: " +
        (migrationError instanceof Error ? migrationError.message : String(migrationError)) +
        ". Rollback error: " + (rollbackError instanceof Error ? rollbackError.message : String(rollbackError))
      );
    }
    throw new Error(
      "Database migration failed. The pre-migration database was restored and passed SQLite integrity verification. Backup: " +
      backup.backupFile + ". Cause: " + (migrationError instanceof Error ? migrationError.message : String(migrationError))
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const appRoot = process.cwd();
  const userDataPath = process.env.TP_USER_DATA;
  const config = {
    databaseUrl: process.env.DATABASE_URL,
    authSecret: process.env.AUTH_SECRET,
    cronSecret: process.env.CRON_SECRET,
  };
  if (!userDataPath) {
    console.error("TP_USER_DATA is required for desktop database bootstrap.");
    process.exitCode = 1;
  } else {
    runDesktopBootstrap({ appRoot, config, userDataPath }).catch((error) => {
      console.error(error instanceof Error ? error.message : "Desktop database bootstrap failed.");
      process.exitCode = 1;
    });
  }
}
