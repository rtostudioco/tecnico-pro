import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertStandaloneBuild } from "./desktop-preflight.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");
const output = path.join(root, "dist", "desktop", "app");

assertStandaloneBuild(root);
await fs.rm(path.dirname(output), { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });
await fs.cp(standalone, output, { recursive: true });
await fs.cp(path.join(root, ".next", "static"), path.join(output, ".next", "static"), { recursive: true });
await fs.cp(path.join(root, "public"), path.join(output, "public"), { recursive: true });

const required = [
  path.join(output, "server.js"),
  path.join(output, ".next", "static"),
  path.join(output, "public"),
  path.join(output, "node_modules", "@prisma", "client"),
  path.join(output, "node_modules", ".prisma", "client"),
];
const missing = [];
for (const target of required) {
  try { await fs.access(target); } catch { missing.push(path.relative(output, target)); }
}
if (missing.length) {
  throw new Error("Desktop stage is incomplete. Missing: " + missing.join(", ") + ". Check Next.js output tracing and Prisma runtime dependencies.");
}
console.log("Desktop app staged at", output);
