import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required to verify the Prisma migration baseline.");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const prisma = new PrismaClient();
let databaseFile;
try {
  const rows = await prisma.$queryRawUnsafe("PRAGMA database_list");
  databaseFile = rows.find((row) => row.name === "main")?.file;
} finally {
  await prisma.$disconnect();
}
if (!databaseFile) throw new Error("Could not resolve the active SQLite database file for migration verification.");
// Prisma resolves SQLite URLs relative to prisma/schema.prisma; use the
// actual path reported by SQLite so the diff command checks the same file.
const absoluteDatabaseUrl = "file:" + databaseFile.replace(/\\/g, "/");
const require = createRequire(import.meta.url);
const prismaCli = require.resolve("prisma/build/index.js");
const output = execFileSync(process.execPath, [
  prismaCli, "migrate", "diff",
  "--from-url", absoluteDatabaseUrl,
  "--to-schema-datamodel", "prisma/schema.prisma",
  "--script",
], { cwd: root, env: process.env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

if (output && !/^(No difference detected\.?|-- This is an empty migration\.)$/i.test(output)) {
  console.error(output);
  throw new Error("The deployed Prisma migrations do not reproduce prisma/schema.prisma. Do not ship this migration set.");
}
console.log("Prisma migration schema matches prisma/schema.prisma.");
