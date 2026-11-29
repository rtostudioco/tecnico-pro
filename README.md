<div align="center">

![Técnico Pro — RTO Studio](public/tecnico-pro-cover.svg)

# TÉCNICO PRO

### IT Operations & Intelligence Platform

**Service management · Asset intelligence · Operational control**

[Product overview](https://github.com/rtostudioco/tecnico-pro/tree/feature/itsm-ticket-asset-link-maintenance-1.4/app/product) · [Documentation](docs/USER-GUIDE.md) · [Installation](docs/INSTALLATION.md) · [Releases](https://github.com/rtostudioco/tecnico-pro/releases)

</div>

---

Técnico Pro is a local-first IT operations workspace in active development by **RTO Studio**. It is designed to connect service desk workflows, customer records, IT assets and technician activity, with optional AI-assisted diagnostics.

> **Development status:** this repository contains a working development foundation, not a production-certified release. The landing page's dashboard artwork uses illustrative sample values. Check the release plan for platform availability.

## Product foundation

- Next.js 15, React 19 and TypeScript.
- Tailwind CSS, Lucide icons and Anime.js dependency for motion work.
- Prisma ORM with SQLite for local development persistence.
- Server-side Dify adapter; API keys never reach the browser.
- Spanish-first workspace with a wine / emerald / graphite / blue visual identity.
- Product overview at `/product`; documentation hub at `/documentation`.

## Workspace modules

| Area | Current development scope |
|---|---|
| Command Center | Operational overview and activity visualization |
| Service Desk | Ticket intake, queue, status, priority, assignment and internal observations |
| Work Orders | Schedule, assign and track preventive/corrective field work linked to tickets and assets |
| Customers | Customer directory and contact records |
| IT Assets | Equipment registry, customer assignment and lifecycle status |
| SLA | Response and resolution targets based on elapsed time |
| AI Intelligence | Optional per-ticket Dify diagnostic assistance; server-side only and technician review required |
| Maintenance | Preventive/corrective history linked to IT assets |
| Security & Identity | Sign-in, database-backed sessions, ADMIN/TECHNICIAN access and audit events |
| User Management | Admin provisioning, role assignment, account status and password reset with session revocation |
| Data Protection | SQLite integrity-checked backup and confirmed restore with SHA-256 metadata |
| Knowledge Base | Searchable technical procedures, technician drafts and administrator publishing control |
| Reports & Analytics | Date-filtered ITSM/SLA/work-order metrics and spreadsheet-safe CSV export |
| Notifications | User-scoped inbox, unread counts and work-order assignment alerts |


## Local development

Requirements: Node.js 22.9+ (Node 22 or 24 LTS recommended), npm 10+ and Git.

### Windows (PowerShell)

```powershell
Copy-Item .env.example .env
npm install
npx prisma generate
npx prisma db push
# Configure AUTH_SECRET and create the first administrator.
# See docs/INSTALLATION.md for the secure bootstrap steps.
npm run dev
```

### Linux

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
# Configure AUTH_SECRET and bootstrap the administrator.
# See docs/INSTALLATION.md for the secure bootstrap steps.
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Product overview: [http://127.0.0.1:3000/product](http://127.0.0.1:3000/product).

See [Local installation](docs/INSTALLATION.md) before changing an existing database. Back up SQLite before schema changes.

## Platform availability

| Platform | Current support | Downloadable native installer |
|---|---|---|
| Windows | Local Node.js + SQLite runtime; PWA after HTTPS deployment | Not published yet |
| Linux | Local Node.js + SQLite runtime; PWA after HTTPS deployment | Not published yet |
| Android | PWA installation path after HTTPS deployment | APK/AAB not published yet |

The [release plan](docs/RELEASE-PLAN.md) defines the acceptance criteria for desktop and Android packages. GitHub Releases is the authoritative location for real downloadable artifacts; no placeholder installers are advertised.

## Dify configuration

Set `DIFY_BASE_URL` and `DIFY_DIAGNOSTIC_API_KEY` in the server-side `.env` file. Never prefix Dify secrets with `NEXT_PUBLIC_`. AI output is advisory and must be reviewed by a technician.

## Quality checks

```bash
npx prisma generate
npm run typecheck
npm run build
```

A GitHub Actions quality workflow checks the type system and production build on Ubuntu and Windows.

## Security and product principles

- Human approval for consequential actions.
- AI suggestions must be explainable and reviewed by a technician.
- Local data stays local by default; offline support must never cache ticket, customer or asset API responses.
- Use `npm run db:backup` regularly and store encrypted copies off-device. Restore only with the documented confirmation and safety-copy workflow.
- Keep `.env`, SQLite databases and backups private.
- Workspace APIs require authenticated sessions. Passwords use scrypt, sessions are revocable and expire after eight hours, login attempts are throttled, and sensitive changes generate audit events. MFA, SSO, self-service password recovery, audit retention/export tooling, backup/restore drills and production hardening remain release blockers.

## Documentation

- [User guide](docs/USER-GUIDE.md)
- [Installation](docs/INSTALLATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Platform and release plan](docs/RELEASE-PLAN.md)
- [Release checklist](docs/RELEASE-CHECKLIST.md)

---

**RTO Studio** · IT that Works_Systems that Scale
