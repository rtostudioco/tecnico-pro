# Release checklist

A release must not be published until all applicable items are verified.

- [ ] Version and changelog updated.
- [ ] Replace the temporary Electron dependency override with a version-compatible, upstream-supported toolchain; `npm ls` must report no invalid dependency relationships.
- [ ] Commit a lockfile and switch CI to reproducible dependency installation (`npm ci`); verify clean Windows and Linux installs.
- [ ] Interactive clean install and first-run validation on physical Windows and Linux devices.
- [x] Automated Windows NSIS silent install/start/uninstall smoke test in CI.
- [x] Automated Linux AppImage/DEB extraction and packaged-launch smoke tests in CI.
- [x] Typecheck and production build passed on Windows and Linux in [Quality Gate run 46815494987](https://github.com/rtostudioco/tecnico-pro/actions/runs/46815494987) for commit `9ae8c2cec14dccad4939c1b61fb358761ef27602`.
- [ ] Re-run and pass the Quality Gate for the latest branch head after subsequent bilingual UI, PWA, and regression-test updates.
- [ ] Desktop first-administrator setup tested on a clean physical installation.
- [ ] SQLite first-run and schema upgrade tested on physical target machines.
- [ ] Complete [physical-device acceptance checklist](./PHYSICAL-DEVICE-ACCEPTANCE.md) for each supported OS.
- [ ] Backup integrity, SHA-256 metadata, restore validation and pre-restore safety copy tested.
- [ ] Off-device encrypted backup storage and restore drill documented.
- [ ] Login uses scrypt password hashes and no default/shared credentials.
- [ ] Session cookies are HttpOnly, SameSite and Secure in production; logout revokes the database session.
- [ ] Expired, inactive-user and revoked sessions are rejected by every protected API route.
- [ ] ADMIN/TECHNICIAN role permissions are verified, including forbidden customer/asset writes by technicians.
- [ ] Login throttling and same-origin mutation checks are verified.
- [ ] Audit events cover authentication and sensitive business operations; admin-only audit API is verified.
- [ ] Notification API returns only the authenticated user’s records; mark-read endpoints reject cross-user IDs and links cannot navigate off-origin.
- [ ] Rate limits, audit retention, error handling and backup/restore are verified.
- [ ] Dify secret remains server-only and AI output requires human review.
- [x] Automated regression tests verify the PWA manifest locale, bilingual offline fallback, and that the service worker never caches API or Next.js private/runtime responses.
- [ ] PWA installability, manifest delivery, and offline fallback verified over HTTPS on physical target browsers.
- [ ] PWA does not cache API or private business data.
- [ ] Native desktop packages signed and tested (if included).
- [ ] Android package signed and tested on physical devices (if included).
- [ ] Release notes include known limitations and supported OS versions.
- [ ] SHA-256 checksums published for each binary artifact.