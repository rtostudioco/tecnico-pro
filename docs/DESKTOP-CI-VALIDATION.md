# Desktop CI validation — 2026-12-02

## Latest result

**Quality Gate run 46909131962 passed on both Windows and Ubuntu** for commit `4039b3e3c25efe10da109665fb1616670c43375d` on branch `feat/complete-bilingual-ui`.

- [GitHub Actions run 46909131962](https://github.com/rtostudioco/tecnico-pro/actions/runs/46909131962)
- Windows job: completed successfully.
- Ubuntu job: completed successfully.
- The preceding run [46908991630](https://github.com/rtostudioco/tecnico-pro/actions/runs/46908991630) also passed on both operating systems.

## What the latest run verified

Both operating systems completed dependency/advisory checks, TypeScript checks, production build, desktop standalone preflight, Electron runtime tests, desktop bootstrap/rollback tests, unpacked desktop package build, desktop bootstrap database integration, first-run administrator integration, PWA offline-shell regression tests, native installer candidate builds, and artifact upload.

### Windows

- Built the x64 NSIS installer candidate: `Técnico Pro-0.1.0-win-x64.exe`.
- Verified the installer artifact and ran the isolated silent per-user install smoke test.
- CI logs explicitly report that code signing was skipped because no signing certificate is configured.
- This is automated runner validation, not an interactive physical-device acceptance test.

### Linux

- Built AppImage: `Técnico Pro-0.1.0-linux-x86_64.AppImage`.
- Built Debian package: `Técnico Pro-0.1.0-linux-amd64.deb`.
- Verified both installer artifacts and completed authenticated package launch smoke tests.
- This is not a system-wide `dpkg` installation test.

## Latest CI artifacts

The run uploaded two unsigned artifacts with seven-day retention. Both were created on 2026-12-02 and expire on 2026-12-09.

| Platform | Artifact | GitHub artifact ID | SHA-256 of ZIP |
|---|---|---:|---|
| Windows | [Download from run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46909131962/artifacts/15621401541) | `15621401541` | `ae3aaed24420106b9ac1da2bd6b053cec2994838f81ef7fffccffd0c67ec240d` |
| Linux | [Download from run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46909131962/artifacts/15618539058) | `15618539058` | `1a59966d9beb4f2fbb61ae6cc2a4d6700c9e99e85d27b998178ab85e80444d90` |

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
