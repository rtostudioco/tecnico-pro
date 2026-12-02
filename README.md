<div align="center">

<img src="public/tecnico-pro-cover.svg" alt="Técnico Pro — RTO Studio" width="100%" />

# TÉCNICO PRO

[Español](https://github.com/rtostudioco/tecnico-pro/blob/main/README.es.md) · [Repository overview](https://github.com/rtostudioco/tecnico-pro)

### IT OPERATIONS, SERVICE MANAGEMENT & INTELLIGENCE

**One workspace for service desk operations, assets, field work and technical knowledge.**

[Product overview](app/product) · [User guide](docs/USER-GUIDE.md) · [Installation](docs/INSTALLATION.md) · [Architecture](docs/ARCHITECTURE.md) · [Release plan](docs/RELEASE-PLAN.md)

<br />

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)
![Electron](https://img.shields.io/badge/Desktop-Electron-47848F?logo=electron&logoColor=white)
![License](https://img.shields.io/badge/License-To%20be%20defined-lightgrey) · [Latest CI validation](https://github.com/rtostudioco/tecnico-pro/actions/runs/46803438600)

</div>

---

## The product

**Técnico Pro** is a local-first IT service management workspace developed by **RTO Studio**. It brings day-to-day technical operations into one coherent system: service requests, customers, IT assets, work orders, maintenance, knowledge, security and operational reporting.

The goal is practical: give small and growing IT teams a clear operational picture, traceable work and safer workflows — without making a cloud service mandatory for core local use.

> **Project status:** active development. The repository includes a working application foundation and an evolving Windows/Linux desktop packaging path. CI installer candidates are experimental, unsigned artifacts; no production release is currently published. The product overview contains illustrative sample data where indicated.

## At a glance

| Capability | What it covers |
|---|---|
| **Command Center** | Operational overview, workload and recent activity |
| **Service Desk** | Ticket intake, queues, priorities, assignment, status and internal notes |
| **Work Orders** | Preventive/corrective field work linked to tickets and assets |
| **Customers** | Customer directory and contact records |
| **IT Assets** | Equipment inventory, customer assignment and lifecycle status |
| **SLA** | Response and resolution targets based on elapsed time |
| **Maintenance** | Asset maintenance history and service traceability |
| **Knowledge Base** | Searchable procedures, technician drafts and administrator publishing |
| **Reports & Analytics** | Date-filtered ITSM/SLA/work-order metrics and spreadsheet-safe CSV export |
| **Notifications** | User-scoped inbox, unread counts and assignment alerts |
| **Security & Identity** | Admin/technician roles, database-backed sessions and audit events |
| **Desktop First Run** | One-time administrator setup for fresh packaged desktop installations |
| **Data Protection** | SQLite integrity checks, backups and confirmed restore workflow |
| **AI Intelligence** | Optional Dify-assisted ticket diagnostics; suggestions remain subject to technician review |

## Product preview

The repository currently includes a designed product cover and an in-app product overview:

- [Open the product overview](app/product)
- [Browse the product UI and documentation](docs/USER-GUIDE.md)

**Application screenshots:** real screenshots of the running authenticated workspace will be added after the current desktop validation cycle. The cover artwork is a brand visual, not a screenshot of live application data.

## Technology

| Layer | Stack |
|---|---|
| Application | Next.js 15, React 19, TypeScript |
| UI | Tailwind CSS, Lucide icons, Anime.js |
| Data | Prisma ORM 6, SQLite |
| AI integration | Server-side Dify adapter |
| Desktop runtime | Electron 45, local Next.js server |
| Installer pipeline | electron-builder, Windows NSIS, Linux AppImage and Debian |
| Quality | TypeScript checks, application build, Electron tests, SQLite bootstrap and rollback integration tests |

Dify is an optional external service. Técnico Pro does not expose Dify credentials to the browser, and AI output is advisory — a technician remains responsible for decisions and actions.

## Architecture & desktop runtime

The desktop shell supervises a local Next.js server bound to loopback. The packaged application stores its SQLite database and generated runtime secrets in the operating system's application-data directory, rather than beside the executable.

The desktop bootstrap is designed to:

1. Create a pre-migration SQLite backup.
2. Apply versioned Prisma migrations.
3. Verify the database and backup integrity.
4. Restore the pre-migration database if a migration fails.
5. Start the local server only after a successful bootstrap.
6. Authenticate the readiness probe with a per-launch token.
7. Shut down the child server through a bounded graceful/forced lifecycle.

Read the [desktop shell engineering notes](docs/ELECTRON-DESKTOP-SHELL.md) for implementation details and current release blockers.

## Run locally

**Requirements:** Node.js 22.9+ (Node 22 or 24 LTS recommended), npm 10+ and Git.

### Windows — PowerShell

```powershell
Copy-Item .env.example .env
npm install
npx prisma generate
npx prisma db push
# Configure AUTH_SECRET and bootstrap the first administrator.
# Follow docs/INSTALLATION.md for the secure setup.
npm run dev
```

### Linux

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
# Configure AUTH_SECRET and bootstrap the first administrator.
# Follow docs/INSTALLATION.md for the secure setup.
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

> Back up an existing SQLite database before schema changes. Do not use `prisma db push` against an existing production database. Follow the documented migration and restore procedures.

## Quality checks

```bash
npm run typecheck
npm run build
npm run test:electron
npm run test:desktop-bootstrap
```

The GitHub Actions quality gate runs on Windows and Ubuntu. Desktop installer candidates are built and smoke-tested on their respective runner platforms. Passing CI does not replace interactive installation, first-run, upgrade and restart testing on physical target machines.

## Security principles

- Human approval for consequential operations.
- AI recommendations are advisory and reviewed by a technician.
- Dify credentials remain server-side; never use a `NEXT_PUBLIC_` variable for secrets.
- Keep `.env`, SQLite databases, backups and customer information private.
- Workspace APIs require authenticated sessions; passwords use scrypt, sessions are revocable and expire, login attempts are throttled, and sensitive changes create audit events.
- Offline support must not cache ticket, customer or asset API responses.

MFA, SSO, self-service password recovery, audit retention/export tooling, production backup drills and physical validation of the new desktop first-run flow remain release blockers.

## Documentation

- [Documentation hub](docs/wiki/README.md)
- [User guide](docs/USER-GUIDE.md)
- [Installation guide](docs/INSTALLATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Desktop shell](docs/ELECTRON-DESKTOP-SHELL.md)
- [Platform and release plan](docs/RELEASE-PLAN.md)
- [Desktop CI validation report](docs/DESKTOP-CI-VALIDATION.md)
- [Physical-device acceptance checklist](docs/PHYSICAL-DEVICE-ACCEPTANCE.md)
- [Release checklist](docs/RELEASE-CHECKLIST.md)

## Roadmap

- [x] Local-first web application foundation
- [x] Core ITSM modules and operational workflows
- [x] SQLite backup, integrity and restore safeguards
- [x] Electron desktop bootstrap and authenticated readiness
- [x] Windows/Linux CI packaging pipeline
- [x] Desktop installer CI evidence documented
- [x] Windows CI silent install/start/uninstall validation
- [ ] Physical-device installation, first-run and upgrade testing
- [ ] Code signing and trusted distribution
- [x] Desktop-only first-run administrator onboarding flow implemented
- [ ] Physical first-run validation and release hardening

## About

Built by **RTO Studio** — *IT that Works_Systems that Scale*.

Técnico Pro is under active development. Licensing and public distribution terms will be defined before the first production release.
