# Electron desktop shell — initial implementation

## Runtime behavior

- Electron supervises the Next.js standalone server as a child Node process.
- The server binds only to 127.0.0.1 on an OS-assigned available port.
- SQLite lives in Electron's userData directory, never beside the executable.
- Per-install AUTH_SECRET and CRON_SECRET values are generated once and stored in userData with restrictive POSIX permissions where supported.
- The renderer uses context isolation, sandboxing, web security, and no Node integration or privileged preload bridge.
- External window navigation is denied; only HTTPS and mailto links are handed to the operating system.

## Build commands

```bash
npm run build
npm run desktop:stage
npm run desktop:package
```

The package command copies the official Electron runtime and the staged app into a host-OS unpacked bundle. CI runs it on Windows and Ubuntu. This avoids adding a third-party packaging dependency while its transitive advisories remain unresolved. This is not a signed installer or a production release.

## Current limitations

- No installer, code signing, auto-update, migration orchestration, first-admin onboarding UI, or Android package is included.
- The shell currently starts the standalone server directly. Before shipping an upgradeable desktop release, it must invoke the safe migration runner from the packaged runtime, make a pre-upgrade backup, validate integrity, and restore on failure.
- First administrator provisioning remains a separate setup workflow; do not ship demo credentials.
- The secret file uses restrictive POSIX permissions on Unix. Windows ACL hardening still requires a dedicated implementation and test.
