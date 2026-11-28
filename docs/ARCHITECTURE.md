# Técnico Pro — Architecture

## Foundation 0.1

The first release is a single Next.js application to reduce operational complexity on the Windows development laptop.

- **Presentation:** React, Tailwind CSS, Lucide icons and Anime.js.
- **Application:** Next.js App Router and server route handlers.
- **Persistence:** Prisma with SQLite for local development.
- **AI orchestration:** Dify through server-only TypeScript adapters.
- **Visual editing:** Onlook edits reusable React components; it is not a runtime dependency.

## Security boundaries

1. Dify credentials are server-only and must never use a `NEXT_PUBLIC_` prefix.
2. The Dify diagnostic endpoint is disabled in production until authentication, authorization, rate limiting and audit logging are implemented.
3. AI output is advisory; a technician must review and approve operational actions.
4. Minimize personal and customer information sent to AI providers.
5. Dashboard sample metrics must remain labelled as illustrative until connected to real records.

## Data model foundation

Users, customers, assets, tickets and ticket observations are represented in the initial Prisma schema. Observation visibility distinguishes internal notes from customer-visible notes.

## Deployment evolution

Start local-first with SQLite. Evaluate PostgreSQL when multi-user concurrency or hosted deployment requires it. Keep Dify external during initial development; self-hosting Dify is optional and not required on the 8 GB laptop.
