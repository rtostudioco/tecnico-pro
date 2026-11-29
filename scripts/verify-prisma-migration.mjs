import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required to verify the Prisma migration baseline.");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const command = process.platform === "win32" ? "npx.cmd" : "npx";
const output = execFileSync(command, [
  "prisma", "migrate", "diff",
  "--from-url", process.env.DATABASE_URL,
  "--to-schema-datamodel", "prisma/schema.prisma",
  "--script",
], { cwd: root, env: process.env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

if (output && !/^(No difference detected\.?|-- This is an empty migration\.)$/i.test(output)) {
  console.error(output);
  throw new Error("The deployed Prisma migrations do not reproduce prisma/schema.prisma. Do not ship this migration set.");
}
console.log("Prisma migration schema matches prisma/schema.prisma.");
