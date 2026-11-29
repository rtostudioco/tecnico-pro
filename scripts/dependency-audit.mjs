import { spawnSync } from "node:child_process";

const result = spawnSync("npm", ["audit", "--json"], { encoding: "utf8", windowsHide: true, shell: process.platform === "win32" });
let report;
try {
  report = JSON.parse(result.stdout || "{}");
} catch {
  console.log("Dependency audit could not be parsed.");
  console.log((result.stderr || result.stdout || "").slice(0, 4000));
  process.exit(0);
}

const vulnerabilities = Object.entries(report.vulnerabilities ?? {});
console.log(`Dependency audit: ${vulnerabilities.length} affected direct/transitive package entries.`);
for (const [name, item] of vulnerabilities) {
  const advisories = (item.via ?? []).map((entry) => typeof entry === "string"
    ? { dependency: entry }
    : { title: entry.title, url: entry.url, range: entry.range });
  console.log(JSON.stringify({
    package: name,
    severity: item.severity,
    isDirect: item.isDirect,
    range: item.range,
    fixAvailable: item.fixAvailable,
    advisories,
  }));
}
console.log("npm audit exit status: " + String(result.status));
if (vulnerabilities.length > 0 || result.status !== 0) {
  console.error("Dependency security gate failed. Resolve or formally review all advisories before release.");
  process.exitCode = 1;
}
