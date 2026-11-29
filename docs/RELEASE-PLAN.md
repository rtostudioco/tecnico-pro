# Platform and release plan

## Release policy

A platform is marked Available only after a build artifact is produced and verified. Source compatibility or a workflow file is not the same as a downloadable release.

| Platform | Current path | Native package status |
|---|---|---|
| Windows | Local Node.js + SQLite runtime; PWA after HTTPS deployment | EXE/MSI not published |
| Linux | Local Node.js + SQLite runtime; PWA after HTTPS deployment | AppImage/DEB/RPM not published |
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
- 2.1 Reports & Analytics: date-filtered ITSM/SLA/work-order metrics, average elapsed resolution time and bounded spreadsheet-safe CSV export.
- 2.2 AI Assist: explicit per-ticket Dify diagnostic action, bounded server-side request, five-per-minute user throttle, internal observation storage and audit events.

## Distribution stages

1. **Web/PWA:** manifest, install metadata and safe offline fallback. Dynamic APIs and SQLite-backed data are never cached by the service worker.
2. **Desktop:** evaluate Tauri or Electron packaging with a managed local application server and SQLite data directory. Build and test Windows and Linux artifacts separately.
3. **Android:** evaluate a TWA or native wrapper only after a stable HTTPS deployment, authentication model and mobile UX review.
4. **Release:** publish versioned GitHub Releases with checksums, release notes, supported OS versions, upgrade/backup instructions and verified artifacts.

## Release acceptance criteria

- Clean install and upgrade test on each supported OS.
- Database creation, backup and restore verified; off-device backup policy and restore drills documented.
- No production secrets embedded in client bundles.
- Authentication, authorization, secure session handling and session revocation.
- No unresolved high/critical dependency advisories; reviewed dependency lockfile and reproducible installs.
- API security, rate limiting, audit events and dependency review.
- MFA/password recovery strategy and operational user provisioning.
- Verified installer signature/notarization where applicable.
- Android package signed and tested on physical devices before APK/AAB distribution.

Until these criteria pass, use the source repository and the local installation guide. The GitHub Releases page is the authoritative location for downloadable builds.
