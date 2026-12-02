# Desktop CI validation — 2026-12-02

## Result

**Quality Gate run 46785635172 passed on both Windows and Ubuntu** for commit `fa107c7ac34632a18e9ee28115c203f32d477c28` on branch `feat/complete-bilingual-ui`.

- [GitHub Actions run 46785635172](https://github.com/rtostudioco/tecnico-pro/actions/runs/46785635172)
- Windows job: completed successfully.
- Ubuntu job: completed successfully.

## What the run verified

Both operating systems completed dependency/advisory checks, Prisma baseline and migration verification, SQLite backup/restore smoke tests, desktop preflight, TypeScript checks, production build, Electron runtime tests, desktop bootstrap/rollback unit tests, packaged desktop database integration, first-run administrator integration, native installer build, and artifact upload.

### Windows

- Built the x64 NSIS installer candidate.
- Launched the packaged Electron application and verified authenticated readiness.
- Ran an isolated silent per-user installation.
- Launched the installed application and verified authenticated readiness.
- Ran the silent uninstaller and verified the installed application executable was removed.
- The run completed the complete installer smoke-test step successfully.

### Linux

- Built native AppImage and Debian package candidates.
- Extracted and launched both packaged candidates through the authenticated readiness smoke test.
- This is not a system-wide `dpkg` installation test.

## CI artifacts

The run uploaded two short-lived artifacts (seven-day retention; created 2026-12-02):

| Platform | Artifact | GitHub artifact ID | SHA-256 of ZIP |
|---|---|---:|---|
| Windows | [Download from run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46785635172) | `15559871108` | `21731daa46ae44cdd20a3effbc51a4bfabdc31413320ad381a2102ad86e9e91f` |
| Linux | [Download from run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46785635172) | `15559441526` | `a5ed9dc44953984fd7194e6f73dedf678e21b55fb0aba7b47b489a73c5af538f` |

These are unsigned CI artifacts, not public releases. Their availability expires according to GitHub Actions artifact retention.

## What this does not certify

- No code signing or Windows publisher identity is configured.
- No interactive first-run walkthrough or visible GUI acceptance test has been completed on a physical target machine.
- No upgrade from an earlier installed release has been tested on physical Windows/Linux devices.
- Linux validation extracts and launches packages; it does not install the DEB system-wide.
- macOS and Android packages are not included.
- The run does not authorize production distribution.

Before a public release, complete the [release checklist](./RELEASE-CHECKLIST.md), especially physical-machine install/upgrade/restart validation, signing, backup/restore drills, and release notes/checksums.
