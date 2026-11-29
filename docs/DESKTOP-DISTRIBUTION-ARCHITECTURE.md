# Desktop Distribution Architecture — Técnico Pro 2.5

**Decision status:** proposed implementation baseline; no installer is claimed or published by this document.

## Objective

Ship a Windows and Linux desktop application that runs the existing Next.js + Prisma + SQLite product locally, keeps business data in the operating-system user-data directory, and can be upgraded without replacing the database.

## Decision: Electron shell with a managed local Next.js server

For the first desktop release, use Electron rather than Tauri.

Reasons:
- The product is already a Node.js full-stack application. Electron can host its UI while supervising the same Node/Next server without introducing a second backend language or an HTTP bridge.
- Prisma's SQLite native engine and generated client remain in their expected Node runtime.
- The same desktop main-process code can be packaged for Windows and Linux.
- Tauri remains a possible later optimization after the app-server lifecycle and data migration contract are stable.

Electron is a packaging/runtime choice, not a security boundary. The local server must still authenticate every API request.

## Runtime topology

1. Electron main process starts a packaged Node-compatible child process running the Next standalone server.js.
2. The Next server binds to 127.0.0.1 only. It must never bind to 0.0.0.0 in desktop mode.
3. Electron loads the local server URL in a hardened BrowserWindow (contextIsolation: true, nodeIntegration: false, sandbox enabled, no remote module).
4. Electron owns the child process lifecycle: startup readiness, renderer reload on startup, graceful shutdown, forced termination after a bounded timeout, and cleanup on application exit.
5. The application must not expose Electron IPC or privileged APIs to renderer code unless a narrowly scoped preload bridge is required and reviewed.

## Data and secrets

- Store the SQLite database under Electron's app.getPath("userData"), not in the installation directory, app bundle, current working directory, or .next.
- Store rotating backups in a sibling backups/ directory under userData, with clear retention controls and an option to export an encrypted copy.
- Construct the Prisma SQLite URL from the absolute userData database path. Normalize Windows separators to forward slashes before creating the Prisma URL; validate this with the existing Windows path smoke test.
- Keep AUTH_SECRET and CRON_SECRET outside renderer bundles. Desktop mode should generate and persist an application secret in a permission-restricted userData configuration file, or use an OS credential store after that integration is implemented. Never ship a shared default secret.
- Do not silently copy a development dev.db into the packaged app. Importing an existing workspace must be an explicit, backed-up migration flow.
- The app must warn and stop if the database path resolves inside the installation directory or an unexpected directory.

## Prisma schema bootstrap and upgrades

The current repository uses prisma db push, not a committed Prisma migration history. That is acceptable for development but is not a sufficient long-term upgrade contract for a desktop product.

Before distributing native installers:
1. Introduce a reviewed, versioned Prisma migration history.
2. Bundle the migration assets and required Prisma migration/runtime binaries with the desktop app.
3. On first launch, create the database in userData and apply migrations.
4. On upgrade, make a verified pre-upgrade SQLite backup, apply migrations, then run PRAGMA integrity_check.
5. If migration or integrity validation fails, restore the pre-upgrade database and show a recoverable error. Never delete or overwrite the only user database.
6. Refuse downgrade to an older app version when the database schema is newer unless a tested restore workflow is used.

Do not use an unreviewed prisma db push against an existing user's database as the installer upgrade mechanism.

## Packaging layout

The desktop build should package:
- Electron main/preload files.
- Next standalone server output.
- .next/static and public assets outside the asar archive where required by runtime tracing.
- The generated Prisma Client and the matching native query engine for each target OS/architecture.
- Versioned Prisma migration assets and a supported migration runner.
- A Node/Electron runtime compatible with the built Next version.

The packaging pipeline must build each target on a compatible runner and verify the native Prisma engine target. Windows x64 and Linux x64 are separate tested artifacts; do not assume a cross-built SQLite native engine works.

## Network and browser hardening

- Bind the local server exclusively to loopback.
- Use a per-install random port and a readiness handshake; do not assume port 3000 is free.
- Use a strict Content Security Policy compatible with the app's assets and motion library.
- Deny arbitrary external navigation and open external links through the operating system only after URL allowlist validation.
- Disable webSecurity overrides, remote debugging, and renderer Node integration.
- Add CSRF/origin tests for the desktop origin and loopback server combination before shipping.
- Do not persist authentication tokens in localStorage; retain the existing HttpOnly session-cookie model.

## Release channels

- Build unsigned development artifacts first for CI smoke testing.
- Publish signed Windows installers and Linux packages only after certificate/signing and clean-machine install tests are complete.
- Never enable unattended auto-update until database backup, migration rollback, artifact signing, and update integrity checks are tested.
- Every release includes version notes, SHA-256 checksums, OS/architecture support, upgrade/backup instructions, and a tested uninstall policy that preserves userData by default.

## Acceptance gates

- [ ] CI builds a Windows x64 package and a Linux x64 package.
- [ ] Clean install launches without a separately installed Node.js.
- [ ] First launch creates the database in userData and provisions a first administrator securely.
- [ ] Restart preserves users, tickets, assets, work orders and settings.
- [ ] Upgrade preserves the database and creates a verified pre-upgrade backup.
- [ ] Failed upgrade restores the prior database and reports the failure.
- [ ] Uninstall does not delete userData unless the user explicitly opts in.
- [ ] Local server is loopback-only and the renderer has no Node integration.
- [ ] No shared secrets or demo credentials are embedded in the installer.
- [ ] Windows and Linux smoke tests cover Prisma native engine loading and backup/restore.

## Current release status

This architecture is a design decision only. Técnico Pro still has no published EXE/MSI, AppImage/DEB, or Android APK/AAB. The desktop implementation must be delivered and tested in subsequent PRs before any platform is described as available.
