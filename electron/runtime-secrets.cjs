const { execFileSync } = require("node:child_process");

function resolveCurrentUserSid({ env = process.env, run = execFileSync } = {}) {
  const output = run("whoami", ["/user", "/fo", "csv", "/nh"], {
    encoding: "utf8",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  const match = output.match(/"(?:[^"]*)","(S-1-[0-9-]+(?:-[0-9]+)+)"/i);
  if (!match) throw new Error("Could not resolve the current Windows user SID for desktop secret permissions.");
  return match[1];
}

function secureWindowsSecretFile(filePath, {
  platform = process.platform,
  run = execFileSync,
} = {}) {
  if (platform !== "win32") return;
  const sid = resolveCurrentUserSid({ run });
  run("icacls", [
    filePath,
    "/inheritance:r",
    "/grant:r",
    `*${sid}:(F)`,
    "*S-1-5-18:(F)",
    "*S-1-5-32-544:(F)",
  ], {
    encoding: "utf8",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

module.exports = { resolveCurrentUserSid, secureWindowsSecretFile };
