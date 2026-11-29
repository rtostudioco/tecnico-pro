# Técnico Pro — User Guide

**RTO Studio · IT Operations & Intelligence**

Técnico Pro is being developed as a local-first IT operations workspace. The current application is a development build; features and release readiness are not implied by the product landing page.

## Workspace areas

- **Command Center:** operational overview and dashboard metrics. Some cards and indicators are still illustrative; check each module's release notes before relying on them.
- **Service Desk:** create and track incidents/requests, search and filter the queue, assign technicians, update status/priority, and add internal observations.
- **Customers:** maintain customer records and contact details.
- **IT Assets:** register equipment, asset tags, category, manufacturer/model/serial, customer assignment and lifecycle status.
- **SLA:** response/resolution targets are currently based on elapsed minutes. Business calendars, holidays and pause-on-wait rules are not yet supported.

## Recommended workflow

1. Register a customer.
2. Register the customer's IT assets and assign ownership.
3. Create a Service Desk ticket and associate its customer and affected asset when the ticket-linking UI is available in the current release.
4. Assign a technician and set priority.
5. Record internal observations and update status as work progresses.
6. Review SLA state and close the ticket after technician confirmation.

## Data and privacy

- Local development persistence uses SQLite through Prisma.
- Keep `.env`, database files and backups private. Never commit production data or secrets.
- Dify is an optional server-side integration. A diagnostic suggestion is not an approval or a substitute for technician review.
- Do not expose the development APIs to the public internet. Production endpoints remain guarded until authentication, authorization, rate limiting and audit controls are implemented.

## Current limitations

Authentication and role-based access, full audit trail, business-hours SLA calendars, automated test coverage, customer-facing portal, native desktop installers and a native Android package are not yet release-ready. Consult [Release plan](RELEASE-PLAN.md) and GitHub Releases for current status.