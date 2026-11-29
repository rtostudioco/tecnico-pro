# Platform and release plan

## Release policy

A platform is marked Available only after a build artifact is produced and verified. Source compatibility or a workflow file is not the same as a downloadable release.

| Platform | Current path | Native package status |
|---|---|---|
| Windows | Run locally with Node.js + SQLite; browser/PWA install after HTTPS deployment | EXE/MSI not published |
| Linux | Run locally with Node.js + SQLite; browser/PWA install after HTTPS deployment | AppImage/DEB/RPM not published |
| Android | PWA shell from secure HTTPS deployment; full operational app blocked pending production auth | APK/AAB not published |

## Functional milestones

- 1.0 Foundation: Next.js application, local SQLite persistence and core workspace.
- 1.1 SLA operations: response/resolution deadlines and operational metrics.
- 1.2 Live activity: ticket creation activity chart and refresh controls.
- 1.3 Customer and asset registry: customer directory, asset inventory and validated API relationships.
- 1.4 Product and distribution foundation: product landing page, documentation hub, PWA shell and cross-platform CI.
- 1.5 Ticket-to-asset workflow and maintenance ledger: select registered customers/assets during ticket intake; preserve asset ownership on ticket creation; record preventive/corrective maintenance history with next-due dates.

## Distribution stages

1. Web/PWA: manifest, install metadata and a safe offline fallback. Dynamic APIs and SQLite-backed data are never cached by the service worker.
2. Desktop: evaluate Tauri or Electron packaging with a managed local application server and SQLite data directory. Build and test Windows and Linux artifacts separately.
3. Android: evaluate a TWA or native wrapper only after a stable HTTPS deployment, authentication model and mobile UX review. Signing keys must be stored as protected CI secrets and never committed.
4. Release: publish versioned GitHub Releases with checksums, release notes, supported OS versions, upgrade/backup instructions and verified artifacts.

## Release acceptance criteria

- Clean install and upgrade test on each supported OS.
- Database creation, backup and restore verified.
- No production secrets embedded in client bundles.
- Authentication, authorization, secure session handling.
- API security, rate limiting, audit events and dependency review.
- Verified installer signature/notarization where applicable.
- Android package signed and tested on physical devices before APK/AAB distribution.

Until these criteria pass, use the source repository and the local installation guide. The GitHub Releases page is the authoritative location for downloadable builds.
