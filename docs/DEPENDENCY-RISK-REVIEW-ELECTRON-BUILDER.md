# Temporary dependency risk review — Electron installer tooling

**Status:** reviewed exception for CI packaging only; not a production-release approval  
**Reviewed:** 2026-11-29  
**Finding:** GHSA-g3hv-75wg-m249 / CVE-2026-118764  
**Affected build dependency:** `minimatch` in the Electron Builder toolchain

## Scope

The advisory affects minimatch versions from 7.0.0 through 11.0.0. The reported denial-of-service condition requires a specially constructed glob pattern and `optimizationLevel >= 2`. In this repository, Electron Builder receives only repository-controlled static file patterns from `electron-builder.config.cjs`; no user, network, ticket, or imported project data is passed into its glob matcher.

The affected packages are development/build tooling pulled by the direct development dependency `electron-builder`. They are not part of the Next.js standalone runtime or the installed application runtime. CI must separately run `npm audit --omit=dev` and fail if any production dependency is affected.

## Upstream status and chosen action

Electron Builder's maintainers merged the v26 backport that widens app-builder-lib's minimatch range so consumers can select the patched 11.x line (upstream PR #10538). The corresponding master fix is PR #10539. At review time, the published stable v26 package has not yet incorporated the backport. Forcing minimatch 11 into the currently published dependency range is unsafe: the older CommonJS caller rejects the ESM-only minimatch 11 API, and a blanket override can break older minimatch consumers.

Therefore this repository does **not** force an incompatible override, does not downgrade Electron Builder to an obsolete major, and does not hide the advisory. CI may continue building unsigned test candidates only under the narrowly scoped review exception below.

## CI exception conditions

The dependency audit may accept this finding for build/test workflows only when all conditions hold:

1. The complete affected-package set is limited to `electron-builder`, `app-builder-lib`, `dmg-builder`, `electron-builder-squirrel-windows`, `@electron/universal`, and `minimatch`.
2. Every finding is moderate and traces only to GHSA-g3hv-75wg-m249 through that toolchain.
3. `npm audit --omit=dev` reports zero production vulnerabilities.
4. No installer is published as a release and no production release is approved by this exception.

Any new package, advisory, severity, or production finding fails the security gate.

## Removal conditions

Remove this exception as soon as a stable Electron Builder v26 release includes the upstream backport and the dependency tree resolves to patched minimatch, or when the installer toolchain is replaced. Re-run the full dependency audit and both platform installer smoke builds before removing the exception. This review must not be used to approve production distribution.
