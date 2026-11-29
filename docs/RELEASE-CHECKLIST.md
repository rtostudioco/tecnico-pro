# Release checklist

A release must not be published until all applicable items are verified.

- [ ] Version and changelog updated.
- [ ] Clean install on Windows and Linux.
- [ ] Typecheck and production build pass on Windows and Linux CI.
- [ ] SQLite first-run, upgrade, backup and restore tested.
- [ ] API endpoints protected by authentication and authorization.
- [ ] Rate limits, audit logging and error handling verified.
- [ ] Dify secret remains server-only and AI output requires human review.
- [ ] PWA manifest and offline fallback verified over HTTPS.
- [ ] PWA does not cache API or private business data.
- [ ] Native desktop packages signed and tested (if included).
- [ ] Android package signed and tested on physical devices (if included).
- [ ] Release notes include known limitations and supported OS versions.
- [ ] SHA-256 checksums published for each binary artifact.