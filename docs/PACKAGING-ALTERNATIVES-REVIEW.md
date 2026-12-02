# Desktop packaging alternatives review

**Reviewed:** 2026-12-02  
**Evaluation branch:** `research/electron-forge-packaging-evaluation`  
**Baseline:** `feat/complete-bilingual-ui` at `496b136ab80114490b51151b10e2effd5a1f6a1f`  
**Status:** research only; no production packaging changes

## Decision summary

No stable, low-risk, drop-in replacement was identified for the current Electron Builder pipeline that preserves all three existing deliverables and their acceptance behavior:

- Windows per-user NSIS installer (`.exe`)
- Linux AppImage
- Debian/Ubuntu `.deb`

**Recommendation:** retain the current Electron Builder 26.18.1 packaging pipeline temporarily, keep its dependency overrides explicitly classified as a release blocker, and continue evaluating upstream stable compatibility. Do not migrate the product to Electron Builder 27 prerelease or replace the installer stack with Forge solely to remove the current semver exception.

This is a technical risk decision, not a declaration that the current dependency tree is fully supported or release-ready.

## Existing product requirements discovered in the repository

The current packaging contract is more specific than simply producing an Electron bundle:

1. The staged application carries a standalone Next.js server and its own dependency tree.
2. The Prisma client, generated client, migrations, and isolated Prisma CLI must survive packaging.
3. Electron launches the local server and verifies authenticated readiness.
4. Windows uses an interactive, per-user NSIS installer with install-directory selection and shortcuts; CI also performs silent install, launch, and uninstall smoke tests.
5. Linux produces both AppImage and DEB artifacts; CI extracts/launches both and verifies the packaged server.
6. The package must preserve local user data across upgrades/uninstalls; physical acceptance is still pending.

Relevant implementation:
- `electron-builder.config.cjs`
- `scripts/package-desktop.mjs`
- `scripts/package-installers.mjs`
- `scripts/installer-install-smoke.mjs`
- `.github/workflows/quality.yml`

A replacement must preserve the staged runtime layout, hooks/copy behavior, artifact names, install semantics, smoke-test coverage, and data-retention behavior—not merely build an Electron executable.

## Candidate A — Electron Builder 26.18.1 stable

**Fit:** highest; already integrated and exercised on Windows and Ubuntu.

Current targets directly match the product requirements: NSIS, AppImage, and DEB. The repository also has working after-pack/resource staging and installer-level smoke tests around this toolchain.

**Blocker:** the temporary npm overrides cross upstream-declared semver ranges for `@electron/universal`, `minimatch`, and `tar`. `npm ls` reports invalid relationships, and no npm lockfile is committed. Zero audit findings in the resolved CI tree does not make this dependency graph semver-valid or reproducible.

**Conclusion:** retain only as a temporary, documented exception while a supported dependency alignment is pursued. It is not approved for production release in its current state.

References:
- Stable v26 documentation: https://www.electron.build/v26/docs/
- Electron Builder changelog: https://www.electron.build/changelog/

## Candidate B — Electron Forge 8.0.1 stable

**Fit:** credible official alternative, but not a drop-in replacement.

The official Forge 8.0.1 release is stable and ESM-only; it requires Node.js 22.17 or newer. The project currently uses Node 22 in CI, so the runner's major version alone does not prove compatibility—the exact runtime would need to be pinned to at least 22.17 and verified.

Forge has maintained makers for Windows Squirrel, WiX/MSI, and Linux DEB/RPM. However:

- Its documented Windows Squirrel maker creates a Setup.exe plus NuGet update package and RELEASES metadata; it is not the current NSIS installer and changes the distribution/update model.
- The documented makers include DEB, but no native AppImage maker is listed in the Forge maker catalog.
- Retaining AppImage would require a separate tool and additional packaging/verification glue.
- Forge's package collection and maker pipeline would need to be adapted to Técnico Pro's staged Next.js/Prisma runtime and custom resource-copy behavior.
- The existing NSIS-specific install/uninstall smoke test would need replacement with equivalent Squirrel or MSI acceptance tests, including upgrade and user-data retention.

**Conclusion:** do not migrate now. Forge is suitable for a deliberate packaging redesign if the product accepts changing the Windows installer technology and adding a separately maintained AppImage path. It does not solve the current three-artifact requirement with less risk.

References:
- Official Forge v8.0.1 release and breaking changes: https://github.com/electron/forge/releases/tag/v8.0.1
- Official Forge documentation: https://www.electronforge.io/
- Squirrel maker behavior: https://www.electronforge.io/config/makers/squirrel.windows
- DEB maker requirements: https://www.electronforge.io/config/makers/deb
- Official maker catalog: https://js.electronforge.io/modules.html

## Candidate C — Electron Packager plus platform-specific installer tools

**Fit:** technically possible, operationally more complex.

Electron Packager creates platform-specific application bundles, but its own documentation recommends Electron Forge or other dedicated tools to create distributables/installers. A custom stack would need to assemble and maintain separate tooling for:

- Windows installer (e.g. WiX/MSI or Squirrel)
- Linux DEB
- Linux AppImage
- signing, metadata, shortcuts, upgrade/uninstall behavior, and artifact verification

This would increase the number of independently versioned tools and custom scripts. It would also transfer more installer lifecycle responsibility into this repository.

**Conclusion:** not preferred unless Electron Builder becomes untenable and Forge cannot meet the required artifact contract.

Reference: https://github.com/electron/packager

## Candidate D — Electron Builder 27 prerelease

**Fit:** not eligible for product adoption at this time.

The 27.0.0-alpha.15 changelog identifies the line as prerelease and documents major changes including ESM-only packages, Node.js >=22.12, and breaking migration requirements. Its app-builder-lib manifest still declares `minimatch: ^10.2.5` and `tar: ^7.5.7`; it therefore does not remove those two override mismatches. Migrating solely to align `@electron/universal` would introduce a major prerelease migration without resolving the full dependency issue.

**Conclusion:** do not use an alpha release in the production branch. Re-evaluate only after a stable v27 release and a complete dependency-manifest review.

References:
- Changelog: https://www.electron.build/changelog/
- v27 documentation and migration warning: https://www.electron.build/docs/

## Next validation gates

1. Monitor stable Electron Builder releases and inspect the exact `app-builder-lib` dependency manifest before changing versions.
2. If no compatible stable release appears, create a disposable experiment that tests whether a narrowly patched/forked stable app-builder-lib can support the patched dependency versions without runtime regressions. Do not apply such a patch to the product branch without proof.
3. For any candidate, require a clean dependency install, `npm ls` without invalid relationships, dependency audit, TypeScript/build tests, Windows and Linux packaging, artifact-level launch tests, and install/upgrade/uninstall data-retention tests.
4. Commit a lockfile only after selecting a semver-valid, reviewed dependency graph; then replace CI `npm install` with `npm ci`.
5. Keep physical-device acceptance, signing, and public release blocked until the release checklist is complete.

## Non-actions

This research branch does not modify `package.json`, installer configuration, CI workflows, the active feature branch, or PR #22. It does not generate or publish installers, sign binaries, or change the repository's default branch.


## Additional gate finding — semver invalidity is currently informational

Review of `scripts/dependency-audit.mjs` on the baseline branch found that it executes `npm ls minimatch @electron/asar @electron/universal tar --all --json` and prints the output, but does not check the command's exit status or parse the dependency tree for `invalid` entries. The script can therefore continue to the npm advisory audit and pass even when `npm ls` reports semver-invalid overrides. This is why a green dependency-audit step must not be interpreted as proof that the dependency graph is semver-valid.

This is a CI gate coverage gap, not evidence of a new production runtime vulnerability. A future product-branch change should make dependency-tree validity an explicit release gate once the overrides have been replaced by a compatible dependency strategy. Avoid turning the active product branch red before a tested remediation is ready; keep this finding documented in the research branch.

The current npm registry metadata continues to list Electron Builder 26.18.1 as the v26 stable tag and 27.0.0-alpha.15 as the prerelease/next tag at the time of this review. The 26.18.1 app-builder-lib manifest still declares the older minimatch/tar ranges; the alpha manifest also still declares those ranges, despite aligning its @electron/universal major. Therefore the newer alpha does not remove the minimatch/tar incompatibility.

References:
- npm Electron Builder version tags: https://www.npmjs.com/package/electron-builder?activeTab=versions
- npm app-builder-lib version tags: https://www.npmjs.com/package/app-builder-lib?activeTab=versions
- Current repository dependency audit script: https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/scripts/dependency-audit.mjs
