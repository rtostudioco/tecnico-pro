# Técnico Pro — User Guide

**RTO Studio · IT Operations & Intelligence**

Técnico Pro is a local-first IT operations workspace. The current application remains a development build; product pages and source compatibility do not imply production readiness.

## Workspace areas

- **Command Center:** operational overview and dashboard metrics. Review release notes before relying on individual indicators.
- **Service Desk:** create and track incidents/requests, search and filter the queue, assign technicians, update status/priority, and add internal observations.
- **Customers:** maintain customer records and contact details.
- **IT Assets:** register equipment, asset tags, category, manufacturer/model/serial, customer assignment and lifecycle status.
- **Ticket relationships:** associate a ticket with a registered customer and active IT asset. Asset ownership is checked; when only an asset is selected, its registered customer is linked automatically.
- **Maintenance:** record preventive/corrective work against an asset, including date, description, technician/provider, optional cost and next due date. The history is retained in the local database.
- **SLA:** response/resolution targets are based on elapsed minutes. Business calendars, holidays and pause-on-wait rules are not supported yet.

## Recommended workflow

1. Register a customer.
2. Register its IT assets and assign ownership.
3. Create a Service Desk ticket and select the customer and affected asset.
4. Assign a technician and set priority.
5. Record internal observations and update status as work progresses.
6. Add maintenance events to the asset history when service is performed.
7. Review SLA state and close the ticket after technician confirmation.

## Data and privacy

- Local development persistence uses SQLite through Prisma.
- Before applying a schema update to an existing database, stop the app and back up the SQLite file.
- Keep .env, database files and backups private. Never commit production data or secrets.
- Dify is an optional server-side integration. AI suggestions are advisory and require human review.
- Do not expose development APIs to the public internet. Production endpoints remain guarded until authentication, authorization, rate limiting and audit controls are implemented.

## Current limitations

Authentication and role-based access, complete audit trail, business-hours SLA calendars, automated integration/e2e tests, customer-facing portal, native desktop installers and a native Android package are not release-ready. Consult Release plan (RELEASE-PLAN.md) and GitHub Releases for current status.
