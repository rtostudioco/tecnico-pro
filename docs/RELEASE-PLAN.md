# Platform and release plan

## Release policy
A platform is marked Available only after a build artifact is produced and verified. Source compatibility or a workflow file is not the same as a downloadable release.

| Platform | Current path | Native package status |
|---|---|---|
| Windows | Local Node.js + SQLite runtime; PWA after HTTPS deployment | NSIS EXE candidate built and install/start/uninstall-smoke-tested in CI; unsigned, not published |
| Linux | Local Node.js + SQLite runtime; PWA after HTTPS deployment | AppImage and DEB candidates built and launch-smoke-tested in CI; unsigned, not published |
| Android | PWA after secure HTTPS deployment and authentication | APK/AAB not published |

## Functional milestones

- 1.0 Foundation: Next.js application, local SQLite persistence and core workspace.
- 1.1 SLA operations: response/resolution deadlines and operational metrics.
- 1.2 Live activity: ticket creation activity chart and refresh controls.
- 1.3 Customer and asset registry.
- 1.4 Product and distribution foundation: landing page, documentation hub, PWA shell and cross-platform CI.
- 1.5 Ticket-to-asset workflow and maintenance ledger.
- 1.6 Security & Identity foundation: scrypt password hashes, one-time admin bootstrap, database-backed revocable sessions, eight-hour expiry, login throttling, same-origin mutation checks, role-gated customer/asset writes and security audit events.
- 1.7 User Management: administrator-only account provisioning, role assignment, account activation/deactivation, admin password resets, self-service password changes with session rotation, and audit trail review.
- 1.8 Work Orders: create and assign operational tasks; link tickets and IT assets; schedule and track preventive/corrective work through planned, active, on-hold, completed and cancelled states.
- 1.9 Data Protection: verified SQLite backup and restore commands, WAL checkpointing, SHA-256 metadata, restore confirmation and pre-restore safety copy.
- 2.0 Knowledge Base: searchable internal technical articles, categories/tags, technician-owned drafts and administrator-controlled publishing/archive lifecycle.
- 2.1 Reports & Analytics: date-filtered ticket/SLA/work-order/maintenance KPIs, average elapsed resolution time and bounded spreadsheet-safe CSV export.
- 2.2 AI Assist: optional server-side Dify ticket diagnostics with request throttling, audit trail and technician review.
- 2.3 Notifications: authenticated per-user inbox, read/unread state and work-order assignment alerts.
- 2.4 Notification Escalations: ticket-assignment alerts plus a bearer-secret-protected SLA scheduler endpoint for 30-minute warnings and overdue notifications. An external scheduler is required; no in-process background worker is assumed.
- 2.5 Desktop Distribution Architecture: Electron selected as the initial desktop shell; loopback-only Next.js server, OS userData database location, hardened renderer, and versioned migration/rollback requirements documented.
- 2.6 Desktop Runtime Preflight: automated checks for standalone build assets, loopback-only binding, absolute SQLite paths, valid ports, and non-placeholder per-install secrets. This is a safety gate, not an Electron runtime or installer.
- 2.7 Prisma Migration Baseline: committed SQLite baseline, conservative legacy-schema adoption with a verified pre-adoption backup, drift rejection, and CI verification that deployed migrations match the Prisma data model.
- 2.8 Electron Desktop Shell: hardened Electron main/preload, supervised loopback Next.js standalone process, per-install secrets, userData SQLite location, and host-OS unpacked package smoke builds.
- 2.9 Protected Desktop Bootstrap & Installer Candidates: versioned Prisma migration orchestration with pre-migration backup and verified rollback; Windows NSIS and Linux AppImage/DEB candidates; CI install/start/uninstall smoke coverage on Windows and packaged launch checks on Linux. Candidates remain unsigned and unpublished.
- 2.10 Desktop First-Run Administrator Setup: packaged-runtime-only onboarding screen and one-time scrypt-protected administrator creation, audit event and concurrent-claim guard. Physical first-run validation remains pending.

## Distribution stages

1. **Web/PWA:** manifest, install metadata and safe offline fallback. Dynamic APIs and SQLite-backed data are never cached by the service worker.
2. **Desktop:** Electron is the selected first packaging direction. Follow [DESKTOP-DISTRIBUTION-ARCHITECTURE.md](./DESKTOP-DISTRIBUTION-ARCHITECTURE.md), [DESKTOP-RUNTIME-PREFLIGHT.md](./DESKTOP-RUNTIME-PREFLIGHT.md), and [PRISMA-MIGRATIONS.md](./PRISMA-MIGRATIONS.md). Build and test Windows and Linux artifacts separately. The current desktop pipeline produces unsigned CI installer candidates and validates their automated install/launch/uninstall path as described in [desktop CI validation](./DESKTOP-CI-VALIDATION.md). These candidates are not signed installers or public releases.
3. **Android:** evaluate a TWA or native wrapper only after a stable HTTPS deployment, authentication model and mobile UX review.
4. **Release:** publish versioned GitHub Releases with checksums, release notes, supported OS versions, upgrade/backup instructions and verified artifacts.

## Release acceptance criteria

- Clean install and upgrade test on each supported OS.
- Database creation, backup and restore verified; off-device backup policy and restore drills documented.
- No production secrets embedded in client bundles.
- Authentication, authorization, secure session handling and session revocation.
- API security, rate limiting, audit events and dependency review.
- MFA/password recovery strategy and operational user provisioning.
- Notification ownership, deduplication, scheduler authorization and retry behavior tested.
- Verified installer signature/notarization where applicable.
- Android package signed and tested on physical devices before APK/AAB distribution.

Until these criteria pass, use the source repository and the local installation guide. The GitHub Releases page is the authoritative location for downloadable builds.
