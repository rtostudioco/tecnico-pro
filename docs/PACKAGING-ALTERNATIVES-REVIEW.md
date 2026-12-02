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


## Additional compatibility inspection — package entry points and type exports

**Reviewed:** 2026-12-02, against the published upstream source manifests.

The override problem is not simply an ESM/CommonJS mismatch:

- `minimatch@11.0.8` exposes both `import` and `require` conditions, with a CommonJS entry point. Therefore its module format alone does not prevent use by CommonJS consumers. It is the first fixed release for the newly published GHSA-c859-jr93-m5j4 range; 11.0.7 and earlier remain affected. See the [GitHub-reviewed advisory mirror](https://osv.dev/vulnerability/GHSA-c859-jr93-m5j4).
- `@electron/universal@2.0.3` declares `minimatch: ^9.0.3`. That branch is affected by the same advisory. The root override for `minimatch@^10.2.5` does not by itself replace this nested dependency. A targeted nested override would cross the declared range; a patched v2 package manifest or maintained fork would be needed to make that relationship honest. The v2 package has CommonJS and ESM entry points, so it should not be replaced with v3 merely to fix minimatch.
- `tar@8.0.4` is also dual-module, but its public exports no longer expose the legacy deep path `tar/dist/commonjs/options`. Electron Builder 26.18.1 imports `TarOptionsWithAliasesAsync` from that exact internal path in `packages/app-builder-lib/src/targets/archive.ts`. The v8 public type surface exports the options types from its root, but does not define the old `TarOptionsWithAliasesAsync` alias. Consequently, simply overriding tar 7 with tar 8 risks a package-export/type-resolution failure even though the runtime `create` function remains available. A compatible app-builder-lib patch/fork would be required, and must be built and tested on both Windows and Linux.
- The tar advisory's affected range is `>7.5.22 <8.0.0`, with the fix in 8.0.0. No patched 7.x release was identified in the advisory data retrieved for this review. See [GHSA-25mm-r35j-6hgm tracking](https://limbo.watch/advisory/GHSA-25mm-r35j-6hgm).

### Revised technical direction

A dependency-metadata-only patch is insufficient. The only credible experiment worth pursuing is a small, explicitly maintained patch/fork of stable `app-builder-lib@26.18.1` plus a patched `@electron/universal@2.0.3` dependency declaration, preserving their CommonJS-compatible runtime paths while updating the affected dependency constraints and the tar type import to the v8 public type surface (or a local equivalent type). This is a candidate, not a validated solution.

Before any product-branch adoption, the experiment must prove all of the following:
1. A clean install and `npm ls --all` complete with no invalid, missing, or extraneous dependency relationships.
2. `npm audit` and the separate tar advisory check report no affected versions.
3. TypeScript compilation confirms the replacement tar type is structurally correct.
4. Electron Builder's complete Windows NSIS and Linux AppImage/DEB packaging and launch smoke tests pass.
5. The patch can be reproduced from a committed lockfile with `npm ci`, without manual edits to `node_modules`.

Until that proof exists, retain the current product branch and PR unchanged. Do not present the present overrides as semver-valid or production-ready.


### Type-level migration detail for the tar experiment

A focused source comparison narrowed the Electron Builder patch surface:
- Electron Builder 26.18.1 uses `TarOptionsWithAliasesAsync` only in its archive target to type the options passed to `tar.create()`.
- tar 7.5.22 defines that legacy alias in `src/options.ts`.
- tar 8.0.4 instead exposes `CreateOptions` and the generic `WithAliases` type from its root type surface; its `create()` overloads accept `WithAliases<CreateOptions>` (with file/no-file overload variants).
- A minimal patch can likely replace the removed legacy type with the tar 8 public `CreateOptions` / `WithAliases` shape and retain the existing runtime `create()` call. This is a type-level compatibility candidate only; TypeScript and package builds must verify it. Do not assume the change is source-compatible until tested.


## Corrected call-site review and isolated compatibility experiment (2026-12-02)

A deeper call-site inspection corrects an overly broad compatibility concern in the previous note:

- Electron Builder 26.18.1 imports **named** `Minimatch` from `minimatch` and constructs it in `app-builder-lib/src/fileMatcher.ts`.
- `@electron/universal@2.0.3` imports the **named** `minimatch` function in both `src/index.ts` and `src/asar-utils.ts`.
- `@electron/asar` 3.x imports a default `minimatch`, but declares the independent dependency range `^3.0.4`. A version-range-scoped override beginning at `>=7.4.0` should leave that legacy v3 dependency untouched. A blanket override must not be used.
- Therefore, the CommonJS default-export incompatibility described in the earlier broad review does **not** establish a break in the two Electron Builder 26.18.1 call sites being remediated. The exact runtime test is included in the isolated proof of concept.

The advisory scope was rechecked against OSV: GHSA-c859-jr93-m5j4 affects minimatch `>=7.4.0 <11.0.8`; the fixed release is 11.0.8. The isolated experiment selects 11.0.9, which is listed as a later stable release. Sources: [OSV advisory](https://osv.dev/vulnerability/GHSA-c859-jr93-m5j4), [minimatch advisory index](https://github.com/isaacs/minimatch/security/advisories).

The proof-of-concept branch `research/electron-dependency-compat-poc` contains a separate package manifest and a dedicated GitHub Actions workflow. Its deliberately narrow overrides are:

- `minimatch@>=7.4.0 <11.0.8` → `11.0.9`
- `tar@>=7.5.22 <8.0.0` → `8.0.4`

The test exercises the actual CommonJS entry points for Electron Builder, minimatch, `@electron/universal`, `@electron/asar`, and tar; creates a real tar archive; checks the npm dependency tree; and runs npm audit. It is intentionally isolated from the product branch.

### tar v8 type surface

The old Electron Builder source type import `TarOptionsWithAliasesAsync` is not a public tar v8 export. The tar v8 root API exports `CreateOptions` and `WithAliases`; the create overload accepting a file uses `WithAliases<CreateOptions> & FileOption`. A small upstream source patch can replace the old annotation with this public type shape if the upstream package itself is being compiled. The published JavaScript call site still calls `create(tarArgs, [tarDirectory])`; the runtime proof of concept checks that operation directly.

**Decision gate:** this experiment is not a product fix until the workflow passes clean install, `npm ls --all`, API tests, archive creation, and audit. If npm still marks overridden edges invalid, the approach is rejected or revised; no invalid tree will be promoted merely because runtime tests pass.
