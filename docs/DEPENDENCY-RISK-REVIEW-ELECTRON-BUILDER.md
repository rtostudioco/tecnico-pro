# Temporary dependency risk review — Electron installer tooling

**Status:** temporary CI-only compatibility overrides; not a production-release approval  
**Reviewed:** 2026-12-01  
**Scope:** Electron Builder 26.18.1 dependency tree, including minimatch and tar advisories

## Current dependency controls

The repository currently applies these targeted npm overrides:

- `minimatch@^10.2.5` → `^11.0.8`
- `tar@^7.5.7` → `^8.0.4`
- `@electron/universal@2.0.3` → `^3.0.6`

The CI dependency audit completed on both Windows and Linux with **zero reported vulnerabilities**. The Windows and Linux logs both showed `npm audit` reporting zero vulnerabilities after installation.

The override for `@electron/universal` is a compatibility exception, not an upstream-supported dependency alignment: Electron Builder 26.18.1 / app-builder-lib 26.18.1 declares `@electron/universal@2.0.3`, while npm resolves 3.0.6 through the override. Consequently, `npm ls` reports this package as **invalid** against app-builder-lib's declared semver range. Do not describe the dependency tree as fully clean or officially supported while this mismatch remains.

The resolved tree observed in CI included `@electron/universal@3.0.6`, its `@electron/asar@4.3.4`, `minimatch@11.0.10`, and `tar@8.0.4`. The older app-builder-lib branch still includes its own `@electron/asar@3.4.1` and nested older glob/minimatch dependencies. The current audit did not report a vulnerability in that resolved tree, but it does not remove the need to align the toolchain with a supported upstream release.

## Platform verification status

- Linux: the 2026-12-01 CI run completed the AppImage and Debian package build and upload steps successfully.
- Windows: electron-builder produced the unsigned NSIS installer and the packaged application passed its startup/readiness smoke check. The full installer smoke test then failed because the application executable remained present after silent uninstall. This is an unresolved packaging/test issue; Windows installer validation is **not passed**.
- Both candidates are CI artifacts only. They are unsigned, unpublished, and not approved for production distribution.

## Security and release constraints

1. Keep the dependency audit enabled on every platform build.
2. Treat any new advisory, unexpected dependency, or production dependency finding as a failure requiring review.
3. Do not publish a release or distribute an installer based solely on this temporary exception.
4. Do not claim the dependency tree is semver-valid while `npm ls` reports the `@electron/universal` mismatch.
5. Re-run full Windows and Linux installer smoke tests after every dependency-toolchain change.
6. Preserve user data and validate upgrade/rollback behavior against an existing installation before production distribution.

## Removal conditions

Remove the temporary overrides when a stable Electron Builder v26 release aligns its declared dependency ranges with patched versions, or when the installer toolchain is replaced. Prefer a supported upstream dependency tree over permanent overrides. After removal, regenerate and commit the npm lockfile, run the full dependency audit, and verify both platform installer candidates and install/uninstall smoke tests.

This review is a record of the current CI evidence, not a security certification, code-signing approval, or production-release approval.
