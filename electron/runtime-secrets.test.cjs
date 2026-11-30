const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtemp, writeFile, readFile, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { resolveCurrentUserSid, secureWindowsSecretFile } = require("./runtime-secrets.cjs");

const TEST_SID = "S-1-5-21-111-222-333-1001";
const WHOAMI_CSV = '"CONTOSO\\\\operator","' + TEST_SID + '"';

test("resolves the current Windows account SID from whoami CSV output", () => {
  const sid = resolveCurrentUserSid({
    run(command, args, options) {
      assert.equal(command, "whoami");
      assert.deepEqual(args, ["/user", "/fo", "csv", "/nh"]);
      assert.equal(options.windowsHide, true);
      return WHOAMI_CSV;
    },
  });
  assert.equal(sid, TEST_SID);
});

test("applies explicit non-inherited ACLs for user, SYSTEM, and local Administrators", () => {
  const calls = [];
  secureWindowsSecretFile("C:\\Users\\operator\\AppData\\Roaming\\TecnicoPro\\runtime-secrets.json", {
    platform: "win32",
    run(command, args) {
      calls.push({ command, args });
      return command === "whoami" ? WHOAMI_CSV : "";
    },
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].command, "whoami");
  assert.equal(calls[1].command, "icacls");
  assert.deepEqual(calls[1].args.slice(1), [
    "/inheritance:r",
    "/grant:r",
    "*" + TEST_SID + ":(F)",
    "*S-1-5-18:(F)",
    "*S-1-5-32-544:(F)",
  ]);
});

test("does not invoke Windows ACL commands on Unix platforms", () => {
  let called = false;
  secureWindowsSecretFile("/tmp/runtime-secrets.json", {
    platform: "linux",
    run() { called = true; },
  });
  assert.equal(called, false);
});

test("fails closed when the current Windows user SID cannot be resolved", () => {
  assert.throws(() => secureWindowsSecretFile("C:\\runtime-secrets.json", {
    platform: "win32",
    run(command) {
      if (command === "whoami") return "unexpected output";
      return "";
    },
  }), /Could not resolve the current Windows user SID/);
});

test("applies and verifies real Windows ACLs on a temporary secret file", {
  skip: process.platform !== "win32",
}, async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tecnico-pro-acl-"));
  const file = path.join(directory, "runtime-secrets.json");
  const aclFile = path.join(directory, "acl-export.txt");
  try {
    await writeFile(file, '{"authSecret":"test"}', { mode: 0o600 });
    secureWindowsSecretFile(file);
    const sid = resolveCurrentUserSid();

    execFileSync("icacls.exe", [directory, "/save", aclFile, "/t", "/c"], {
      encoding: "utf8",
      windowsHide: true,
    });
    const exportedAcl = await readFile(aclFile, "utf16le");
    const fileLine = exportedAcl.split(/\r?\n/).find((line) => /runtime-secrets\.json/i.test(line));
    assert.ok(fileLine, "icacls export did not contain the secret file: " + exportedAcl);

    const entries = [...fileLine.matchAll(/\(([^()]*)\)/g)].map((match) => match[1].split(";"));
    for (const expectedSid of [sid, "S-1-5-18", "S-1-5-32-544"]) {
      const entry = entries.find((parts) => parts.length === 6 && parts[5] === expectedSid);
      assert.ok(entry, "missing explicit ACL entry for " + expectedSid + " in " + fileLine);
      assert.equal(entry[0], "A", "expected an allow ACE for " + expectedSid);
      assert.equal(entry[1], "", "ACL entry must not inherit permissions for " + expectedSid);
      assert.equal(entry[2], "FA", "expected full control for " + expectedSid);
    }
    assert.equal(entries.length, 3, "secret ACL must contain only the three explicitly authorized entries");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
