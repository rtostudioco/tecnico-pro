# Local installation

## Requirements

- Node.js 20.9 or newer (Node 22 LTS recommended).
- npm 10 or newer.
- Git.
- Windows PowerShell, Linux shell, or macOS terminal.
- SQLite is managed by Prisma; no separate database server is required for local development.

## Windows (PowerShell)

    git clone https://github.com/rtostudioco/tecnico-pro.git
    cd tecnico-pro
    Copy-Item .env.example .env
    npm install
    npx prisma generate
    npx prisma db push
    npm run dev

Open http://127.0.0.1:3000. The Command Center is the application workspace; the product overview is at http://127.0.0.1:3000/product and documentation at http://127.0.0.1:3000/documentation.

## Linux

    git clone https://github.com/rtostudioco/tecnico-pro.git
    cd tecnico-pro
    cp .env.example .env
    npm install
    npx prisma generate
    npx prisma db push
    npm run dev

Open http://127.0.0.1:3000.

## Updating an existing workspace

1. Stop the development server.
2. Back up the SQLite database file configured by DATABASE_URL.
3. Pull the reviewed branch/version.
4. Run npm install.
5. Run npx prisma generate.
6. Run npx prisma db push to apply the reviewed schema changes.
7. Run npm run typecheck, npm run build, then npm run dev.

The maintenance-history release adds a table to the local Prisma schema. Do not run database changes against valuable data without a backup.

## Database

The default local configuration uses SQLite. Keep the database file and .env out of version control. Review schema changes before running database commands against valuable data.

## Production note

This is a development setup, not a production deployment guide. Do not expose the current API routes to an untrusted network. Authentication, authorization, rate limiting, secure secret management, backups, monitoring and audit logging must be completed before production use.

## Android

Android support currently means an installable PWA when the app is hosted over HTTPS. Open the deployed URL in Chrome, use the browser menu and choose Install app or Add to Home screen when offered. A standalone APK/AAB is not currently published. A local server on a Windows PC is not an Android install package; the phone must be able to reach a secured deployment or a network-accessible host.
