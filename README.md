# Técnico Pro

**IT Operations & Intelligence Platform by RTO Studio.**

Técnico Pro is a local-first IT service management platform for support teams and MSPs. It combines service operations, asset management, technical observations and AI-assisted diagnostics through Dify.

## Foundation 0.1.0

- Next.js 15 + React 19 + TypeScript
- Tailwind CSS, Lucide icons and Anime.js motion
- Prisma + SQLite data model
- Server-side Dify adapter; API keys never reach the browser
- Spanish-first interface
- Wine / emerald / graphite / blue visual identity

## Requirements

- Node.js 20.9+
- npm 10+

## Windows quick start

Open PowerShell in the repository root:

```powershell
Copy-Item .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Open http://localhost:3000. Health endpoint: http://localhost:3000/api/health.

## Dify configuration

Set `DIFY_BASE_URL` and `DIFY_DIAGNOSTIC_API_KEY` in the server-side `.env` file. The endpoint `POST /api/ai/diagnostic` validates input, calls Dify from the server, and marks every response as requiring technician review. Never prefix Dify secrets with `NEXT_PUBLIC_`.

## Service Desk 1.0 (local development)

The first operational module is available at `/service-desk`:

- Create and list tickets in SQLite.
- Search by ticket code, subject, description or customer; filter by status and priority.
- Assign seeded demo technicians and update status or priority.
- Add internal observations and review ticket activity history.
- Seed clearly labelled demo customers, technicians and tickets with `npm run db:seed`.

After the initial database setup, run:

```powershell
npm run db:seed
npm run dev
```

The ticket and technician APIs are intentionally blocked when `NODE_ENV=production`. Authentication, authorization, rate limiting and production audit controls must be implemented before enabling these endpoints in a deployed environment.

## Product modules

Command Center, Service Desk, Work Orders, IT Assets, Maintenance, Customers, Technicians, TP Intelligence Center, Knowledge Base, Reports, Billing and Administration.

## Product principles

- Human approval for consequential actions.
- AI suggestions must be explainable and reviewed by a technician.
- Auditability and data minimization.
- Core workflows remain usable when Dify is offline.
- Demo dashboard metrics are illustrative, not live operational data.

## Status

Foundation 0.1.0 + Service Desk 1.0 — dashboard foundation, SQLite ticket CRUD, technician assignment, internal observations and ticket activity history. The dashboard metrics remain illustrative. Authentication, role-based authorization, automated tests and production hardening remain pending.
