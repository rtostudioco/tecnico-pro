import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const require = createRequire(import.meta.url);
const minimatch = require("minimatch");
const universal = require("@electron/universal");
const tar = require("tar");
const asar = require("@electron/asar");
const dirCompare = require("dir-compare");

assert.equal(typeof minimatch.minimatch, "function", "minimatch named function export");
assert.equal(typeof minimatch.Minimatch, "function", "Minimatch class export");
assert.equal(typeof universal.makeUniversalApp, "function", "@electron/universal CommonJS entry");
assert.equal(typeof tar.create, "function", "tar create API");
assert.equal(typeof asar.createPackage, "function", "@electron/asar API");
assert.equal(typeof dirCompare.compareSync, "function", "dir-compare API");

assert.equal(minimatch.minimatch("!literal", "\\!literal"), true, "literal leading exclamation is escaped");
assert.equal(minimatch.minimatch("#literal", "\\#literal"), true, "literal leading hash is escaped");

const tmp = await mkdtemp(path.join(os.tmpdir(), "tecnico-pro-tar8-"));
try {
  const source = path.join(tmp, "source");
  await mkdir(source);
  await writeFile(path.join(source, "probe.txt"), "tar-v8-ok");
  const asarFile = path.join(tmp, "probe.asar");
  await asar.createPackage(source, asarFile);
  assert.ok((await readFile(asarFile)).length > 0, "@electron/asar creates an archive through its legacy glob/minimatch stack");

  const left = path.join(tmp, "left");
  const right = path.join(tmp, "right");
  await mkdir(left);
  await mkdir(right);
  await writeFile(path.join(left, "same.txt"), "same");
  await writeFile(path.join(right, "same.txt"), "same");
  const compared = dirCompare.compareSync(left, right, { excludeFilter: ["*.skip"] });
  assert.equal(compared.same, true, "dir-compare legacy minimatch filter works");

  const archive = path.join(tmp, "probe.tar");
  await tar.create({ file: archive, cwd: source, portable: true }, ["probe.txt"]);
  const bytes = await readFile(archive);
  assert.ok(bytes.length > 512, "tar v8 created a non-empty archive");
} finally {
  await rm(tmp, { recursive: true, force: true });
}

const builderVersion = execFileSync(process.execPath, [path.join("node_modules", "electron-builder", "cli.js"), "--version"], { encoding: "utf8" }).trim();
assert.equal(builderVersion, "26.18.1", "stable electron-builder CLI loads");

const ls = execFileSync("npm", ["ls", "--all", "--json"], { encoding: "utf8" });
const tree = JSON.parse(ls);
const found = { minimatch: [], tar: [] };
function visit(node) {
  for (const [name, child] of Object.entries(node.dependencies ?? {})) {
    if (name === "minimatch" || name === "tar") found[name].push(child.version);
    visit(child);
  }
}
visit(tree);
assert.ok(found.minimatch.includes("11.0.9"), "affected minimatch branches resolve to 11.0.9");
assert.ok(found.tar.includes("8.0.4"), "affected tar branch resolves to 8.0.4");
assert.ok(found.minimatch.includes("3.1.5"), "legacy minimatch 3 dependency remains available");
console.log(JSON.stringify({ builderVersion, versions: found }, null, 2));
