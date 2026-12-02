# Physical-device acceptance — Windows desktop

This checklist is for validating a downloaded CI installer on a real Windows 10/11 x64 machine. It complements, but does not replace, the automated CI checks in [DESKTOP-CI-VALIDATION.md](./DESKTOP-CI-VALIDATION.md).

## Before testing

- Use a disposable test machine or Windows account. Do not use customer or production data.
- Download the Windows artifact from the [Quality Gate run 46909131962](https://github.com/rtostudioco/tecnico-pro/actions/runs/46909131962/artifacts/15621401541) while it is still retained by GitHub Actions (expires 2026-12-09).
- Verify the downloaded artifact ZIP against the SHA-256 digest recorded by GitHub:

```powershell
Get-FileHash .\tecnico-pro-installers-Windows.zip -Algorithm SHA256
# Expected artifact ZIP digest (Windows CI artifact, not the installer EXE):
# ae3aaed24420106b9ac1da2bd6b053cec2994838f81ef7fffccffd0c67ec240d
```

- Extract the ZIP and confirm the installer is `Técnico Pro-0.1.0-win-x64.exe`.
- This candidate is unsigned. Windows may show an unknown-publisher warning. Do not bypass Microsoft Defender or any malware alert; stop and investigate any security detection.

## Interactive installation

- [ ] Installer opens without an unexpected crash.
- [ ] Per-user installation completes without administrator elevation.
- [ ] Destination selection works if changed from the default.
- [ ] Start Menu shortcut is created.
- [ ] Desktop shortcut is created.
- [ ] The installed application appears in Windows installed-apps settings.
- [ ] Installer does not launch a second unwanted copy automatically.

Record the Windows edition/build, installer filename, and the locally calculated installer EXE SHA-256.

## First launch and account readiness

- [ ] Application opens a visible desktop window.
- [ ] Local server becomes ready without a port or database error.
- [ ] Login page renders and can be used.
- [ ] No default/shared administrator password is exposed.
- [ ] First administrator can be provisioned using a documented supported flow.

**First-run check:** this branch now includes a desktop-only one-time administrator setup screen. Verify that a fresh install opens it, that it accepts a valid strong password, that the resulting administrator can sign in, and that a second visit redirects to login. If the screen is missing or the flow fails, record it as a release blocker. Do not guess credentials, edit the SQLite database manually, or ship with a shared default account.

## Data persistence and restart

Only continue if you can sign in using a properly provisioned test administrator.

- [ ] Create a clearly synthetic test customer/ticket (for example, QA-LOCAL-ONLY).
- [ ] Close Técnico Pro using its normal window controls.
- [ ] Reopen it from the Start Menu.
- [ ] Sign in again and confirm the test record persists.
- [ ] Restart Windows and repeat the check.

Locate the database without opening or modifying it:

```powershell
Get-ChildItem -Path $env:APPDATA,$env:LOCALAPPDATA `
  -Filter tecnico-pro.sqlite -File -Recurse -ErrorAction SilentlyContinue `
  | Select-Object FullName,Length,LastWriteTime
```

The expected database filename is tecnico-pro.sqlite under Electron's per-user application data directory. Do not upload the database or runtime-secrets file as test evidence.

## Uninstall and reinstall

- [ ] Uninstall through Windows Installed Apps.
- [ ] Confirm the application executable and shortcuts are removed.
- [ ] Record whether the per-user database remains. Do not assume uninstall preserves or deletes user data.
- [ ] Reinstall the same candidate.
- [ ] Confirm the observed data-retention behavior and whether the app can recover its previous database safely.

Do not test an in-place upgrade with valuable data. A prior-version upgrade test requires a separately identified earlier build and a verified copy of the test database.

## Evidence to capture

- Windows edition and build.
- Installer filename and SHA-256.
- Installation destination and whether elevation was requested.
- First-launch result and any visible error (redact usernames and local paths).
- Database persistence after app restart and Windows reboot.
- Uninstall/reinstall data-retention result.
- Genuine screenshots of the running app window (no mockups).
- Pass/fail for every checkbox, with a short note for each failure.

## Release decision

Passing this checklist on one machine is evidence, not broad compatibility certification. Repeat on each supported Windows version and complete the Linux physical-install/upgrade checks before a public release. Code signing, first-admin onboarding, upgrade/rollback testing, backup/restore drills, release notes and checksums remain separate release gates.
