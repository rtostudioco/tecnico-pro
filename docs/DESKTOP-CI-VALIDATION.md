# Desktop CI validation — 2026-11-30

## Result

**Quality Gate #603 passed on both Windows and Ubuntu** for commit `5235d621bf1e631e681f71d696209b4e6bb0bd2f` on branch `feature/desktop-safe-bootstrap-2.9`.

- [GitHub Actions run #603](https://github.com/rtostudioco/tecnico-pro/actions/runs/46386203927)
- Windows job: `141737056106` — passed.
- Ubuntu job: `141737055574` — passed.

## What the run verified

Both operating systems completed dependency/advisory checks, Prisma baseline and migration verification, SQLite backup/restore smoke tests, desktop preflight, TypeScript checks, production build, Electron runtime tests, desktop bootstrap/rollback unit tests, packaged desktop database integration, native installer build, and artifact upload.

### Windows

- Built the x64 NSIS installer candidate (`Técnico Pro-0.1.0-win-x64.exe`; 284,617,432 bytes before artifact compression).
- Launched the packaged Electron application and verified authenticated readiness and clean exit.
- Ran an isolated silent per-user installation.
- Launched the installed application and verified authenticated readiness.
- Ran the silent uninstaller and verified the installed application executable was removed.
- Log confirmation: `NSIS install, authenticated app startup, and silent uninstall smoke test passed.`

### Linux

- Built native AppImage and Debian package candidates.
- Extracted and launched both packaged candidates through the authenticated readiness smoke test.
- This is not a system-wide `dpkg` installation test.

## CI artifacts

The run uploaded two short-lived artifacts (seven-day retention):

- [Windows installer candidates](https://github.com/rtostudioco/tecnico-pro/actions/runs/46386203927/artifacts/15361860624)
- [Linux installer candidates](https://github.com/rtostudioco/tecnico-pro/actions/runs/46386203927/artifacts/15360379983)

These are unsigned CI artifacts, not public releases. Their availability expires according to GitHub Actions artifact retention.

## What this does not certify

- No code signing or Windows publisher identity is configured.
- No interactive first-run walkthrough or visible GUI acceptance test has been completed on a physical target machine.
- No upgrade from an earlier installed release has been tested on physical Windows/Linux devices.
- Linux validation extracts and launches packages; it does not install the DEB system-wide.
- macOS and Android packages are not included.
- The run does not authorize production distribution.

Before a public release, complete the [release checklist](./RELEASE-CHECKLIST.md), especially physical-machine install/upgrade/restart validation, signing, backup/restore drills, and release notes/checksums.
