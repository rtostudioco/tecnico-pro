# Architecture overview

## Product
Técnico Pro is a local-first IT operations and service management workspace by RTO Studio.

## Application stack
- Next.js 15 App Router, React 19 and TypeScript.
- Tailwind CSS and Lucide icon system.
- Prisma ORM with SQLite for local development persistence.
- Zod request validation.
- Optional Dify integration through a server-only adapter.

## Main boundaries
- app/: routes, layouts and API handlers.
- components/: interactive workspace modules.
- lib/: server-side integrations and shared infrastructure.
- prisma/: relational schema and seed/backfill scripts.
- docs/: product, installation and engineering documentation.

## Data ownership
SQLite is the local source of truth. Customers own assets; tickets may reference a customer and asset; assets own maintenance records. Maintenance history is stored independently from ticket observations so preventive service can be recorded even when no incident exists. The service worker may provide a static offline fallback, but it must not cache API responses, ticket data, customer records, asset records, credentials or database content.

## AI boundary
Dify calls are server-side only. API keys must never use a NEXT_PUBLIC_ prefix. AI outputs are advisory and require human review.

## Security status
The current development APIs are not production-ready. Authentication, authorization, rate limiting, CSRF/session protections where applicable, audit events, backup/restore, secure deployment configuration and security testing are release blockers.
