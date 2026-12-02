# Temporary dependency risk review — Electron installer tooling

**Status:** temporary CI-only compatibility overrides; not a production-release approval  
**Reviewed:** 2026-12-02  
**Scope:** Electron Builder stable 26.18.1 dependency tree, current 27.0.0-alpha.15 comparison, minimatch and tar advisories

## Current dependency controls

The repository currently applies these targeted npm overrides:

- `minimatch@^10.2.5` → `^11.0.8`
- `tar@^7.5.7` → `^8.0.4`
- `@electron/universal@2.0.3` → `^3.0.6`

The CI dependency audit completed on Windows and Linux with **zero reported vulnerabilities**. This audit result does not imply that the dependency tree is semver-valid or fully supported by upstream.

## Upstream compatibility investigation — 2026-12-02

Inspected the upstream `app-builder-lib/package.json` at the official Electron Builder release tags:

- Stable `electron-builder@26.18.1` declares `@electron/universal: 2.0.3`, `minimatch: ^10.2.5`, and `tar: ^7.5.7`.
- The newest published major line observed during this review is `electron-builder@27.0.0-alpha.15` (prerelease), which declares `@electron/universal: ^3.0.6`, but still declares `minimatch: ^10.2.5` and `tar: ^7.5.7`.
- The alpha package is ESM (`type: module`), requires Node `>=22.12.0`, and updates several major Electron packaging dependencies. It is not a drop-in stable patch for the current application.

Official upstream evidence:
- Stable manifest: https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.1/packages/app-builder-lib/package.json
- Alpha manifest: https://github.com/electron-userland/electron-builder/blob/electron-builder%4027.0.0-alpha.15/packages/app-builder-lib/package.json
- Upstream releases: https://github.com/electron-userland/electron-builder/releases

**Decision:** do not migrate Técnico Pro to Electron Builder 27 alpha merely to align the universal package. It remains prerelease software with major runtime/tooling changes, and it does not remove the minimatch/tar override mismatch. Keep the current exception explicitly documented until a stable upstream release or a separately tested stable alternative resolves the dependency alignment.

The upstream `@electron/universal@2.0.3` manifest also declares `minimatch@^9.0.3`. The current minimatch advisory affects versions from 7.4.0 up to (but not including) 11.0.8, so reverting the universal override to v2 would reintroduce a vulnerable nested minimatch line unless that package's dependency graph were separately patched and validated. The v3 manifest removes that minimatch dependency, but requires Node >=22.12.0 and ESM packaging. This is why the current override is retained as a documented exception rather than simply rolled back.

Security advisory evidence:
- minimatch GHSA-c859-jr93-m5j4 / CVE-2026-140006: affected `>=7.4.0 <11.0.8`, fixed in 11.0.8: https://github.com/advisories/GHSA-c859-jr93-m5j4
- node-tar GHSA-25mm-r35j-6hgm: affected `>=7.5.22 <8.0.0`, fixed in 8.0.0: https://github.com/advisories/GHSA-25mm-r35j-6hgm

## Current semver exception

The override for `@electron/universal` is a compatibility exception, not an upstream-supported dependency alignment: Electron Builder 26.18.1 / app-builder-lib 26.18.1 declares `@electron/universal@2.0.3`, while npm resolves 3.0.6 through the override. Consequently, `npm ls` reports this package as **invalid** against app-builder-lib's declared semver range. The minimatch and tar overrides also cross the declared major ranges. Do not describe the dependency tree as fully clean or officially supported while these mismatches remain.

The resolved tree observed in CI included `@electron/universal@3.0.6`, its `@electron/asar@4.3.4`, `minimatch@11.0.10`, and `tar@8.0.4`. The older app-builder-lib branch still includes its own `@electron/asar@3.4.1` and nested older glob/minimatch dependencies. The current audit did not report a vulnerability in that resolved tree, but it does not remove the need to align the toolchain with a supported upstream release.

## Platform verification status

- Latest Quality Gate run [46909131962](https://github.com/rtostudioco/tecnico-pro/actions/runs/46909131962) passed on Windows and Ubuntu for product commit `4039b3e3c25efe10da109665fb1616670c43375d`.
- Follow-up Quality Gate run [46920810981](https://github.com/rtostudioco/tecnico-pro/actions/runs/46920810981) passed on Windows and Ubuntu for documentation commit `9ea1ee3f4453f5573f509a95aef36262f1ffb2ca`.
- Windows: NSIS x64 candidate generated, verified, and subjected to isolated silent per-user install smoke test.
- Linux: AppImage and DEB candidates generated and verified; authenticated package launch smoke tests completed.
- Both candidates are CI artifacts only. They are unsigned, unpublished, and not approved for production distribution.
- Physical-device validation remains outstanding: fresh interactive install, first administrator setup, login, restart/persistence, upgrade, backup/restore, and uninstall/data-retention behavior.

## Reproducibility status

There is no committed npm lockfile. CI currently installs from package ranges, so dependency resolution is not yet reproducible. Do not mark reproducible installation complete. Add and validate a lockfile only after selecting a dependency strategy that has been reviewed, and require clean `npm ci`, `npm ls`, audit, and Windows/Linux packaging checks.

## Security and release constraints

1. Keep the dependency audit enabled on every platform build.
2. Treat any new advisory, unexpected dependency, or production dependency finding as a failure requiring review.
3. Do not publish a release or distribute an installer based solely on this temporary exception.
4. Do not claim the dependency tree is semver-valid while `npm ls` reports the `@electron/universal`, minimatch, or tar mismatches.
5. Re-run full Windows and Linux installer smoke tests after every dependency-toolchain change.
6. Preserve user data and validate upgrade/rollback behavior against an existing installation before production distribution.
7. Treat successful CI install/uninstall smoke tests as runner evidence only; require physical-device acceptance before signing or publishing.
8. Do not promote Electron Builder 27 alpha into the product branch without a separate migration branch and full regression testing.

## Removal conditions

Remove the temporary overrides when a stable Electron Builder release aligns its declared dependency ranges with patched versions, or when the installer toolchain is replaced by a stable, supported alternative. After choosing the compatible tree, regenerate and commit the npm lockfile, require `npm ci` and `npm ls` to pass without invalid dependencies, run the full dependency audit, and verify both platform installer candidates and install/uninstall smoke tests.

This review is a record of current CI and upstream-manifest evidence, not a security certification, code-signing approval, or production-release approval.
