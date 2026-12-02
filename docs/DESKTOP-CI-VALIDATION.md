# Desktop CI validation — 2026-12-02

## Latest result

**Quality Gate run 46815494987 passed on both Windows and Ubuntu** for commit `9ae8c2cec14dccad4939c1b61fb358761ef27602` on branch `feat/complete-bilingual-ui`.

- [GitHub Actions run 46815494987](https://github.com/rtostudioco/tecnico-pro/actions/runs/46815494987)
- Windows job: completed successfully.
- Ubuntu job: completed successfully.

## What the run verified

Both operating systems completed dependency/advisory checks, Prisma baseline and migration verification, SQLite backup/restore smoke tests, desktop preflight, TypeScript checks, production build, Electron runtime tests, desktop bootstrap/rollback unit tests, packaged desktop database integration, first-run administrator integration, native installer build, and artifact upload.

### Windows

- Built the x64 NSIS installer candidate.
- Ran the isolated silent per-user install smoke test.
- Verified authenticated application startup after installation.
- Ran silent uninstall and verified removal of the installed application executable.
- This is automated runner validation, not an interactive physical-device acceptance test.

### Linux

- Built AppImage and Debian package candidates.
- Ran authenticated package launch smoke tests.
- This is not a system-wide `dpkg` installation test.

## CI artifacts

The run uploaded two unsigned artifacts with seven-day retention. Both were created on 2026-12-02 and expire on 2026-12-09.

| Platform | Artifact | GitHub artifact ID | SHA-256 of ZIP |
|---|---|---:|---|
| Windows | [Download from run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46815494987) | `15572748412` | `b728ef11ad50e411d95ff7c63d78fc94b9ab69c958dccd972d3599b8ac94317f` |
| Linux | [Download from run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46815494987) | `15573548209` | `baccedc882069fcc7980586ded46d31758269979ba522e447bfefc6dd26e0754` |

The SHA-256 values identify the downloaded artifact ZIP files, not the installer binaries inside them. These are temporary CI artifacts, not public releases.

## What this does not certify

- No code signing or Windows publisher identity is configured.
- No interactive first-run walkthrough or visible GUI acceptance test has been completed on a physical target machine.
- No physical upgrade from an earlier installed release has been tested on Windows/Linux.
- Linux validation does not install the DEB system-wide.
- macOS and Android packages are not included.
- The run does not authorize production distribution.
- The temporary `@electron/universal` override remains a documented semver compatibility exception; the dependency tree is not yet fully semver-valid/upstream-supported.

Before a public release, complete the [release checklist](./RELEASE-CHECKLIST.md), especially physical-machine install/upgrade/restart validation, signing, backup/restore drills, and release notes/checksums.
