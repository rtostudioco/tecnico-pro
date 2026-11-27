# Técnico Pro — Architecture Decision Record

## 1. Product boundary

Técnico Pro is the operational workspace. Dify is the AI workflow/orchestration engine. They are separate services connected through a backend adapter.

## 2. MVP modules

1. Dashboard and operational overview.
2. Service requests and incidents.
3. IT asset inventory.
4. Maintenance scheduling and history.
5. Knowledge base / troubleshooting procedures.
6. AI technical assistant connected to Dify.
7. Basic audit events and user roles.

Build in that order; do not implement every module at once.

## 3. Runtime topology

```
Browser
  |
  | HTTP (localhost)
  v
React + TypeScript / Vite
  |
  | REST API
  v
FastAPI backend
  |             |
  |             +---- SQLite (initial local database)
  |
  +---- Dify API (optional; key stored server-side)
```

## 4. Hardware constraints

Target workstation: Ryzen 5 5500U, 8 GB RAM, integrated Radeon graphics, approximately 127 GB free at the time of initial setup.

Consequences:
- Do not require Kubernetes, multiple containers, or local model inference.
- Do not make Docker a prerequisite for the app.
- Keep database and API lightweight.
- Dify may run on another machine or hosted endpoint during development.
- If self-hosting Dify on this laptop is later attempted, first measure available RAM and disk; close other workloads and expect resource pressure.

## 5. Security requirements

- Dify API key must never be exposed to frontend code.
- Use environment variables for secrets.
- Validate and constrain all backend inputs.
- Keep audit records for sensitive operations.
- AI output is advisory. No autonomous changes to endpoints, accounts, network devices, or production systems.
- Require explicit human confirmation before actions with operational impact.
- Use synthetic/demo data during development.

## 6. Initial implementation

The first slice provides:
- React dashboard shell and responsive dark interface.
- FastAPI health endpoint.
- Backend configuration for optional Dify integration.
- No live customer data, authentication, database migrations, or Dify chat endpoint yet.

## 7. Next milestones

- M1: local development setup and smoke tests.
- M2: SQLite persistence and request/incident CRUD.
- M3: asset inventory and maintenance.
- M4: knowledge base and Dify chat adapter.
- M5: authentication, roles, audit trail, packaging and backup/restore.
