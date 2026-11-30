const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveCurrentUserSid, secureWindowsSecretFile } = require("./runtime-secrets.cjs");

test("resolves the current Windows account SID from whoami CSV output", () => {
  const sid = resolveCurrentUserSid({
    run(command, args, options) {
      assert.equal(command, "whoami");
      assert.deepEqual(args, ["/user", "/fo", "csv", "/nh"]);
      assert.equal(options.windowsHide, true);
      return '"CONTOSO\\\\operator","S-1-5-21-111-222-333-1001"';
    },
  });
  assert.equal(sid, "S-1-5-21-111-222-333-1001");
});

test("applies explicit non-inherited ACLs for user, SYSTEM, and local Administrators", () => {
  const calls = [];
  secureWindowsSecretFile("C:\\Users\\operator\\AppData\\Roaming\\TecnicoPro\\runtime-secrets.json", {
    platform: "win32",
    run(command, args) { calls.push({ command, args }); return ""; },
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].command, "whoami");
  assert.equal(calls[1].command, "icacls");
  assert.deepEqual(calls[1].args.slice(1), [
    "/inheritance:r",
    "/grant:r",
    "*S-1-5-21-111-222-333-1001:(F)",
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
