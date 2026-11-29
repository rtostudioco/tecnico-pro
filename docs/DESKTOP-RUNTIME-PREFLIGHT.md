# Desktop Runtime Preflight

This is a packaging safety gate, not an installer or a desktop runtime. It validates two things before Electron packaging is introduced:

- The Next.js standalone build contains its server, static assets, and public assets.
- A future desktop launch configuration is loopback-only, uses a valid port, stores SQLite at an absolute path, and supplies a unique non-placeholder AUTH_SECRET.

## Commands

After a production build:

```bash
npm run desktop:preflight
```

Run the configuration guard when the desktop launcher is ready to provide its per-install environment:

```bash
HOSTNAME=127.0.0.1 PORT=43127 DATABASE_URL=file:/absolute/user-data/tecnico-pro.sqlite AUTH_SECRET=<unique-secret-at-least-32-characters> node scripts/desktop-preflight.mjs
```

On Windows PowerShell, set the same environment variables with `$env:HOSTNAME`, `$env:PORT`, `$env:DATABASE_URL`, and `$env:AUTH_SECRET`.

## Safety boundaries

- This script never creates, migrates, deletes, or modifies a database.
- It rejects wildcard/network host binding.
- It rejects relative SQLite paths so packaged apps cannot accidentally write into the installation directory.
- It rejects short or obvious placeholder secrets.
- It does not prove that a path is writable, outside the install directory, or protected by OS permissions. The Electron main process must enforce those checks before launch.
- It does not replace a versioned Prisma migration history, verified backups, or migration rollback.

## Current status

The preflight gate is an implementation prerequisite only. Electron runtime code, installers, migration assets, and clean-machine upgrade tests remain outstanding.
