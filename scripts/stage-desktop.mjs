import fs from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertStandaloneBuild } from "./desktop-preflight.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");
const output = path.join(root, "dist", "desktop", "app");
const cliModulesRoot = path.join(output, "prisma-cli", "node_modules");

function resolvePackageRoot(name, fromDirectory) {
  let directory = path.resolve(fromDirectory);
  while (true) {
    const candidate = path.join(directory, "node_modules", ...name.split("/"));
    try {
      const manifest = JSON.parse(readFileSync(path.join(candidate, "package.json"), "utf8"));
      if (manifest.name === name) return candidate;
    } catch {}
    const parent = path.dirname(directory);
    if (parent === directory) break;
    directory = parent;
  }
  throw new Error("Could not locate installed package root for " + name + " from " + fromDirectory + ".");
}

// Copy Prisma CLI and its runtime dependency closure outside Next's traced
// runtime tree. Resolve package roots from manifests, not package export
// conditions (which may point at TypeScript declaration files).
async function copyCliDependency(name, fromDirectory, visited, optional = false) {
  if (visited.has(name)) return;
  let source;
  try {
    source = resolvePackageRoot(name, fromDirectory);
  } catch (error) {
    if (optional) return;
    throw new Error("Required Prisma CLI dependency could not be resolved: " + name + ". " + error.message);
  }
  visited.add(name);
  const target = path.join(cliModulesRoot, ...name.split("/"));
  const sourceManifest = JSON.parse(await fs.readFile(path.join(source, "package.json"), "utf8"));
  let copyRequired = true;
  try {
    const targetManifest = JSON.parse(await fs.readFile(path.join(target, "package.json"), "utf8"));
    copyRequired = targetManifest.version !== sourceManifest.version;
  } catch {}
  if (copyRequired) {
    await fs.rm(target, { recursive: true, force: true });
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.cp(source, target, { recursive: true, dereference: true });
  }
  for (const dependency of Object.keys(sourceManifest.dependencies ?? {})) {
    await copyCliDependency(dependency, source, visited, false);
  }
  for (const dependency of Object.keys(sourceManifest.optionalDependencies ?? {})) {
    await copyCliDependency(dependency, source, visited, true);
  }
}

assertStandaloneBuild(root);
await fs.rm(path.dirname(output), { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });
await fs.cp(standalone, output, { recursive: true });
await fs.cp(path.join(root, ".next", "static"), path.join(output, ".next", "static"), { recursive: true });
await fs.cp(path.join(root, "public"), path.join(output, "public"), { recursive: true });

// Prisma CLI is a development dependency and is not part of Next.js standalone
// tracing. Its dependency closure is bundled so migrations do not require a
// system Node/npm installation.
const cliRoot = resolvePackageRoot("prisma", root);
const cliManifest = JSON.parse(await fs.readFile(path.join(cliRoot, "package.json"), "utf8"));
await copyCliDependency("prisma", root, new Set());
if (!cliManifest.version) throw new Error("Prisma CLI package version could not be verified.");

await fs.cp(path.join(root, "prisma"), path.join(output, "prisma"), { recursive: true });
await fs.mkdir(path.join(output, "scripts", "lib"), { recursive: true });
await fs.copyFile(path.join(root, "scripts", "desktop-bootstrap.mjs"), path.join(output, "scripts", "desktop-bootstrap.mjs"));
await fs.copyFile(path.join(root, "scripts", "prepare-migrations.mjs"), path.join(output, "scripts", "prepare-migrations.mjs"));
await fs.copyFile(path.join(root, "scripts", "lib", "database.mjs"), path.join(output, "scripts", "lib", "database.mjs"));

const required = [
  path.join(output, "server.js"),
  path.join(output, ".next", "static"),
  path.join(output, "public"),
  path.join(output, "node_modules", "@prisma", "client"),
  path.join(output, "node_modules", ".prisma", "client"),
  path.join(cliModulesRoot, "prisma", "build", "index.js"),
  path.join(output, "prisma", "schema.prisma"),
  path.join(output, "prisma", "migrations", "migration_lock.toml"),
  path.join(output, "scripts", "desktop-bootstrap.mjs"),
  path.join(output, "scripts", "prepare-migrations.mjs"),
  path.join(output, "scripts", "lib", "database.mjs"),
];
const missing = [];
for (const target of required) {
  try { await fs.access(target); } catch { missing.push(path.relative(output, target)); }
}
if (missing.length) {
  throw new Error("Desktop stage is incomplete. Missing: " + missing.join(", ") + ". Check Next.js output tracing and packaged migration dependencies.");
}
console.log("Desktop app staged with Prisma migrations at", output);
