import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relativePath) => readFile(path.join(root, relativePath), "utf8");

test("PWA manifest follows the English-first installation default", async () => {
  const manifest = await read("app/manifest.ts");
  assert.match(manifest, /lang:\s*"en-US"/);
});

test("offline fallback contains English and Spanish copy and respects the saved locale", async () => {
  const page = await read("public/offline.html");
  assert.match(page, /lang="en-US"/);
  assert.match(page, /data-lang="en"/);
  assert.match(page, /data-lang="es"/);
  assert.match(page, /tecnico_pro_locale/);
  assert.match(page, /tecnico-pro-locale/);
  assert.match(page, /You're offline\./);
  assert.match(page, /Estás sin conexión\./);
  assert.match(page, /does not cache tickets, customers, assets, or API responses/i);
  assert.match(page, /no almacena en caché tickets, clientes, activos ni respuestas de API/i);
});

test("service worker caches only the offline shell, never private API or Next assets", async () => {
  const worker = await read("public/sw.js");
  assert.match(worker, /const CACHE_NAME = "tecnico-pro-shell-v2"/);
  assert.match(worker, /cache\.add\(OFFLINE_URL\)/);
  assert.match(worker, /request\.method !== "GET"/);
  assert.match(worker, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(worker, /url\.pathname\.startsWith\("\/_next\/"\)/);
  assert.match(worker, /if \(request\.mode !== "navigate"\) return/);
  assert.match(worker, /fetch\(request\)\.catch/);
});
