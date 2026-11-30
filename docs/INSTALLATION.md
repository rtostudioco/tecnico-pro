# Local installation

## Requirements

- Node.js 22.9 or newer (Node 22 or 24 LTS recommended).
- npm 10 or newer.
- Git.
- Windows PowerShell, Linux shell, or macOS terminal.
- SQLite is managed by Prisma; no separate database server is required for local development.

## Windows (PowerShell)

```powershell
git clone https://github.com/rtostudioco/tecnico-pro.git
cd tecnico-pro
Copy-Item .env.example .env
npm install
```

Open `.env` and set:
- `DATABASE_URL="file:./dev.db"`
- `AUTH_SECRET` to a random secret. Generate one with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Copy the generated value into `.env` in place of the placeholder. Never commit this file.

Then run:

```powershell
npx prisma generate
npx prisma db push
.\scripts\create-admin.ps1
npm run dev
```

The administrator bootstrap script prompts for the email, display name and a hidden password. Use a password of at least 12 characters with lowercase, uppercase, a number and a symbol. If a passwordless demo administrator already exists, the script upgrades that record; otherwise it creates the first administrator. It refuses to overwrite an administrator that already has credentials.

Open http://127.0.0.1:3000/login and sign in. The workspace is at http://127.0.0.1:3000. Product overview and documentation remain public at `/product` and `/documentation`.

## Linux

```bash
git clone https://github.com/rtostudioco/tecnico-pro.git
cd tecnico-pro
cp .env.example .env
npm install
```

Generate a secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Put the generated value in `AUTH_SECRET` in `.env`, then:

```bash
npx prisma generate
npx prisma db push
export TP_ADMIN_EMAIL="admin@example.com"
export TP_ADMIN_NAME="Workspace Administrator"
read -s -p "Administrator password: " TP_ADMIN_PASSWORD; export TP_ADMIN_PASSWORD; echo
npm run db:create-admin
unset TP_ADMIN_EMAIL TP_ADMIN_NAME TP_ADMIN_PASSWORD
npm run dev
```

Open http://127.0.0.1:3000/login.

## Packaged desktop first run

On a fresh Windows/Linux desktop installation, Técnico Pro opens a dedicated first-run screen when no administrator with credentials exists. Enter the administrator name, email and a strong password (12+ characters with lowercase, uppercase, number and symbol). The password is stored as a scrypt hash. The setup endpoint is enabled only in the packaged Electron runtime, can be used once, writes an audit event, and then sends you to the normal sign-in screen. No default/shared administrator credentials are included.

This first-run screen is not enabled for ordinary web deployments or the development server. For those environments, use the documented one-time administrator bootstrap script below/above and keep the database and environment secrets private.

## Updating an existing workspace

1. Stop the development server.
2. Back up the SQLite database file configured by `DATABASE_URL`.
3. Pull the reviewed branch/version.
4. Run `npm install`.
5. Run `npx prisma generate`.
6. Run `npx prisma db push` to apply the reviewed schema changes.
7. Ensure `AUTH_SECRET` is set in the existing `.env`.
8. If this is the first authenticated release, run `.\scripts\create-admin.ps1` in PowerShell to upgrade the passwordless seeded administrator or create the first admin.
9. Run `npm run typecheck`, `npm run build`, then `npm run dev`.

Do not run schema changes against valuable data without a verified backup. The 1.6 release adds session, login-attempt and audit tables; 1.7 adds user password metadata; 1.8 adds work orders.

## Database backup and restore

Stop the development server first so no other process can write to SQLite, then create a verified backup:

```powershell
npm run db:backup
```

The command checks SQLite integrity, checkpoints the WAL, creates a timestamped file under `backups/` and writes a SHA-256 metadata sidecar. The backup directory is excluded from Git. Copy backups to a separate encrypted/off-device location; a backup on the same disk is not disaster recovery.

To restore, stop the development server and run the command with the exact backup filename:

```powershell
npm run db:restore -- ".\\backups\\tecnico-pro-2026-11-29T10-00-00-000Z.sqlite" --confirm
```

The actual timestamp will differ. On Linux/macOS, the same commands work with a POSIX path, for example:

```bash
npm run db:backup
npm run db:restore -- "backups/tecnico-pro-2026-11-29T10-00-00-000Z.sqlite" --confirm
```

Restore validates the file and SHA-256 metadata, creates a pre-restore safety copy of the current database, replaces the database and runs an integrity check. Use a backup made by a compatible Técnico Pro schema version. Back up `.env` separately and keep `AUTH_SECRET` private; it is not stored in SQLite.

## Authentication and roles

- Passwords are stored as scrypt hashes; plaintext passwords are never written to SQLite.
- Sessions use random opaque tokens stored as SHA-256 hashes in SQLite and an HttpOnly, SameSite=Strict cookie.
- Sessions expire after eight hours. Logout revokes the server-side session.
- Five failed login attempts for an email/IP key trigger a 15-minute cooldown.
- `ADMIN` users can create/update customers and IT assets. Authenticated technicians can work with tickets and record maintenance.
- The first administrator is created through the one-time bootstrap script; there is no public registration endpoint.

## Production note

This is still a development release, not a production deployment guide. Configure HTTPS, secure proxy headers, protected secret storage, database backups and restore drills, monitoring, retention policy, security review, and a documented password recovery/admin provisioning process before exposing it to an untrusted network. Multi-factor authentication, SSO, user-management UI and full audit review UI are not implemented yet.

## Android

Android support currently means an installable PWA when the app is hosted over HTTPS. Open the secured URL in Chrome and choose **Install app** or **Add to Home screen** when offered. A standalone APK/AAB is not currently published.
