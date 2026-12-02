import { spawnSync } from "node:child_process";

function runAudit(args) {
  const result = spawnSync("npm", args, {
    encoding: "utf8",
    windowsHide: true,
    shell: process.platform === "win32",
  });
  let report;
  try {
    report = JSON.parse(result.stdout || "{}");
  } catch {
    throw new Error("Dependency audit could not be parsed. " + (result.stderr || result.stdout || "").slice(0, 4000));
  }
  return { result, report, vulnerabilities: Object.entries(report.vulnerabilities ?? {}) };
}

const dependencyTree = spawnSync("npm", ["ls", "minimatch", "@electron/asar", "@electron/universal", "tar", "--all", "--json"], {
  encoding: "utf8",
  windowsHide: true,
  shell: process.platform === "win32",
});
console.log("Relevant build-tool dependency tree:");
console.log((dependencyTree.stdout || dependencyTree.stderr || "npm ls returned no dependency tree").slice(0, 12000));

if (dependencyTree.error || dependencyTree.status !== 0) {
  console.error("Dependency tree validation failed: npm ls reported invalid, missing, or extraneous dependencies.");
  console.error(dependencyTree.error?.message || dependencyTree.stderr || `npm ls exited with status ${dependencyTree.status}`);
  process.exitCode = 1;
}

const full = runAudit(["audit", "--json"]);
const production = runAudit(["audit", "--omit=dev", "--json"]);
const vulnerabilities = full.vulnerabilities;
const productionVulnerabilities = production.vulnerabilities;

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
console.log("Production dependency audit: " + productionVulnerabilities.length + " affected package entries.");

const reviewedPackages = new Set([
  "@electron/universal",
  "app-builder-lib",
  "dmg-builder",
  "electron-builder",
  "electron-builder-squirrel-windows",
  "minimatch",
]);
const reviewedAdvisory = "https://github.com/advisories/GHSA-g3hv-75wg-m249";
const reviewedBuildToolchainOnly = vulnerabilities.length > 0 && vulnerabilities.every(([name, item]) => {
  if (!reviewedPackages.has(name) || item.severity !== "moderate" || !Array.isArray(item.via) || item.via.length === 0) return false;
  return item.via.every((entry) => typeof entry === "string"
    ? reviewedPackages.has(entry)
    : entry.url === reviewedAdvisory && entry.name === "minimatch");
});

if (vulnerabilities.length === 0 && full.result.status === 0 &&
    productionVulnerabilities.length === 0 && production.result.status === 0) {
  console.log("Dependency security gate passed.");
} else if (reviewedBuildToolchainOnly && productionVulnerabilities.length === 0 &&
    production.result.status === 0) {
  console.warn("TEMPORARY REVIEWED EXCEPTION: GHSA-g3hv-75wg-m249 is confined to the Electron Builder development toolchain.");
  console.warn("Production dependencies are clean. See docs/DEPENDENCY-RISK-REVIEW-ELECTRON-BUILDER.md.");
  console.warn("This exception permits unsigned CI test candidates only; it is not production-release approval.");
} else {
  console.error("Dependency security gate failed. Resolve or formally review all advisories before release.");
  process.exitCode = 1;
}
