# Técnico Pro — User Guide

**RTO Studio · IT Operations & Intelligence**

Técnico Pro is a local-first IT operations workspace in active development. It is not yet a production-certified release.

## Sign-in and access

- Open `/login` and sign in with the administrator or technician account created by the workspace administrator.
- Sessions are stored server-side and represented in the browser by an HttpOnly cookie. The session expires after eight hours; use the identity control in the top-right corner to sign out or change your password. Changing a password revokes other active sessions.
- There is no public sign-up. Administrators create accounts and can reset passwords from `/users`; no self-service password recovery is available. Do not share credentials.
- **ADMIN:** full workspace access, including customer and asset registry changes.
- **TECHNICIAN:** access to operational data, ticket handling and maintenance records. Customer and asset registry writes, user management and audit review are restricted to administrators.
- **User Management:** administrators create/deactivate accounts, assign roles and reset passwords. Deactivating an account or resetting its password revokes existing sessions.
- **Security Audit:** administrators review the latest authentication and operational audit events.

## Workspace areas

- **Command Center:** operational overview and dashboard metrics.
- **Service Desk:** create and track incidents/requests, search and filter the queue, assign technicians, update status/priority, add internal observations and request an optional Dify AI diagnostic suggestion. AI output is saved as an internal note and must be reviewed before action.
- **Customers:** maintain customer records and contact details (ADMIN writes).
- **IT Assets:** register equipment, asset tags, category, manufacturer/model/serial, customer assignment and lifecycle status (ADMIN writes).
- **Ticket relationships:** associate a ticket with a registered customer and active IT asset. Asset ownership is checked; when only an asset is selected, its registered customer is linked automatically.
- **Maintenance:** record preventive/corrective work against an asset, including date, description, technician/provider, optional cost and next due date.
- **Work Orders:** plan preventive, corrective, installation, configuration and inspection tasks; link tickets/assets, assign technicians, set scheduled/due dates and track status through completion or cancellation. Assignments generate an in-app notification for the selected technician.
- **Knowledge Base:** capture troubleshooting procedures and repeatable fixes. Technicians can create and edit their own drafts; administrators review, publish and archive articles. Technicians can read published articles and their own drafts.
- **Reports & Analytics:** review ticket volumes by status/priority, overdue SLA exposure, work-order lifecycle, average elapsed resolution hours and maintenance costs. Choose a local date range and export up to 5,000 tickets and 5,000 work orders to CSV.
- **Notifications:** receive in-app alerts when a work order is assigned or reassigned to your account. The bell refreshes periodically; items can be marked read individually or in bulk.
- **SLA:** response/resolution targets use elapsed minutes. Business calendars, holidays and pause-on-wait rules are not supported yet.

## Recommended workflow

1. An administrator registers a customer.
2. An administrator registers its IT assets and assigns ownership.
3. A technician creates a Service Desk ticket and selects the customer and affected asset.
4. The technician records work, changes status and priority, and adds internal observations.
5. Create a work order for planned or field work, linking the ticket and affected asset where applicable.
6. Assign a technician, set scheduled/due dates and update the work order as work progresses.
7. Record maintenance events against the asset when service is performed.
8. Capture validated resolutions in the Knowledge Base as drafts; an administrator can review and publish reusable procedures.
9. Review SLA state and close the ticket after technician confirmation.

## Security and data

- Local development persistence uses SQLite through Prisma. Administrators can create verified backups with `npm run db:backup` and restore only after stopping the server with `npm run db:restore -- <backup-file> --confirm`.
- Passwords use scrypt hashing; session tokens are random, stored only as hashes in the database and delivered via an HttpOnly cookie.
- Failed sign-ins are throttled. Login, logout, ticket, customer, asset and maintenance actions generate audit events.
- API mutations enforce same-origin checks and authenticated sessions.
- Keep `.env`, database files and backups private. Store backup copies off-device and encrypted; never commit production data or secrets.
- Dify remains optional and server-side only. When AI Assist is used, the ticket subject, description and basic asset metadata are sent to the configured Dify endpoint. Do not submit sensitive data unless your organization authorizes that transfer. AI suggestions are advisory and require human review. AI Assist is limited to five requests per user per minute.

## Current limitations

MFA, SSO, password recovery, self-service password recovery, advanced session/device management, business-hours SLA calendars, complete integration/e2e tests, customer portal and native desktop/mobile installers are not release-ready. Consult [Release plan](RELEASE-PLAN.md).
