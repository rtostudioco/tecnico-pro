# Release checklist

## Build and compatibility
- [ ] Clean install on Windows and Ubuntu.
- [ ] Prisma schema generation and database push succeed.
- [ ] TypeScript check and production build pass on both platforms.
- [ ] PWA manifest, offline fallback and service worker behavior verified.
- [ ] No API or private data is cached by the service worker.

## Identity and access
- [ ] Login uses scrypt password hashes and no default/shared credentials.
- [ ] Session cookies are HttpOnly, SameSite and Secure in production; logout revokes the database session.
- [ ] Expired, inactive-user and revoked sessions are rejected by every protected API route.
- [ ] ADMIN/TECHNICIAN role permissions are verified, including forbidden customer/asset writes by technicians.
- [ ] Login throttling and same-origin mutation checks are verified.
- [ ] Audit events cover authentication and sensitive business operations; admin-only audit API is verified.
- [ ] Rate limits, audit retention, error handling and backup/restore are verified.

## Data protection
- [ ] SQLite first-run and schema upgrade tested.
- [ ] Backup integrity, SHA-256 metadata, restore validation and pre-restore safety copy tested on Windows and Linux.
- [ ] Off-device encrypted backup storage and restore drill documented.

## Dependency and application security
- [ ] package-lock.json is committed and npm ci is used in CI/release builds.
- [ ] npm audit has no unresolved high/critical production dependency advisories, or formally approved mitigations are documented.
- [ ] Dependency updates are reviewed for major-version compatibility.
- [ ] Production secrets are stored in protected environment/CI settings.
- [ ] HTTPS, reverse-proxy headers, security headers/CSP and rate limits are verified.
- [ ] MFA, password recovery, incident response and account provisioning procedures reviewed.

## Distribution
- [ ] Windows EXE/MSI produced, signed where applicable and clean-install tested.
- [ ] Linux AppImage/DEB/RPM produced and clean-install tested.
- [ ] Android APK/AAB signed and tested on physical devices.
- [ ] Release notes, checksums, upgrade and restore instructions published.
