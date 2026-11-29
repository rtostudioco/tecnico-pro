# Architecture overview

## Product
Técnico Pro is a local-first IT operations and service management workspace by RTO Studio.

## Application stack
- Next.js 15 App Router, React 19 and TypeScript.
- Tailwind CSS and Lucide icon system.
- Prisma ORM with SQLite for local development persistence.
- Zod request validation.
- Node.js crypto scrypt, random tokens, SHA-256 and HMAC for identity primitives.
- Optional Dify integration through a server-only adapter.

## Main boundaries
- `app/`: routes, layouts and API handlers.
- `components/`: interactive workspace modules.
- `lib/`: server-side integrations, authentication and shared infrastructure.
- `prisma/`: relational schema and seed/backfill scripts.
- `scripts/`: secure local administrator bootstrap.
- `docs/`: product, installation and engineering documentation.

## Identity and access
- Passwords are scrypt hashes; the application never stores plaintext passwords.
- Login issues a cryptographically random opaque token. Only its SHA-256 hash is persisted in `UserSession`.
- The browser receives an HttpOnly, SameSite=Strict cookie; production cookies are Secure.
- Server APIs validate the database-backed session, expiry and active user state on every request.
- Sessions expire after eight hours and are revoked at logout.
- Login attempts are throttled using a 15-minute window and HMAC-keyed email/IP identifier.
- ADMIN can create/update customer and asset records. Both ADMIN and TECHNICIAN can work on tickets and maintenance.
- The middleware is a user-experience redirect only; API authorization is independently enforced in route handlers.

## Audit events
`AuditLog` stores login success/failure, logout, ticket creation/update/observations, customer and asset changes, and maintenance creation. IP addresses are not stored in clear text; a keyed HMAC digest is retained for security correlation.

## Data ownership
SQLite is the local source of truth. Customers own assets; tickets may reference a customer and asset; assets own maintenance records and work orders. Work orders may link a ticket, an asset, an assignee and the creating user. The service worker must not cache API responses, ticket data, customer records, asset records, credentials or database content.

## In-app notifications
User-scoped notifications are stored in SQLite, queried only for the authenticated recipient and support read/unread state. Work-order assignment and reassignment create deduplicated alerts. The account controls refresh the inbox every 60 seconds; notification links are restricted to same-origin relative paths.

## Reporting and export
Authenticated report endpoints aggregate ticket status/priority, overdue response/resolution deadlines, elapsed resolution time, work-order lifecycle and maintenance costs over a selected local date range. CSV exports are bounded to 5,000 tickets and 5,000 work orders per request and neutralize spreadsheet formula prefixes.

## Knowledge management
Internal knowledge articles are authored by authenticated users and default to DRAFT. Technicians may edit their own drafts; only administrators can publish or archive content. Published articles are visible to all authenticated workspace users. Article create/update/publish actions are audited.

## Database protection
Local SQLite backup/restore tooling uses PRAGMA integrity checks, WAL checkpointing, timestamped copies and SHA-256 sidecar metadata. Restore requires an explicit confirmation flag and creates a pre-restore safety copy before replacing the active database. Off-device storage, encryption at rest and scheduled backup automation remain operator responsibilities.

## AI boundary
Dify calls are server-side only through the ticket AI diagnosis endpoint. The server sends ticket subject, description and basic asset metadata to the configured Dify endpoint with a bounded timeout and a five-request-per-user-per-minute limit. API keys must never use a `NEXT_PUBLIC_` prefix. AI outputs are saved as internal observations, are advisory and require human review. Do not send sensitive data to an external Dify service without organizational authorization.

## Security limitations and release blockers
MFA, SSO, self-service password recovery, audit retention/export tooling, advanced session/device management, automated security integration tests, deployment secret rotation, production HTTPS/proxy hardening and backup/restore drills remain outstanding. This branch is a security foundation, not a production security certification.
