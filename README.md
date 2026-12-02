<div align="center">

<img src="https://raw.githubusercontent.com/rtostudioco/tecnico-pro/feat/complete-bilingual-ui/public/tecnico-pro-cover.svg" alt="Técnico Pro by RTO Studio" width="100%" />

# TÉCNICO PRO

### IT OPERATIONS · SERVICE MANAGEMENT · TECHNICAL INTELLIGENCE

**Technology operations. Under control.**

[Español](README.es.md) · [Current development](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui) · [Product overview](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui/app/product) · [Documentation](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui/docs) · [CI validation](https://github.com/rtostudioco/tecnico-pro/actions)

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Electron](https://img.shields.io/badge/Desktop-Electron-47848F?logo=electron&logoColor=white)
![SQLite](https://img.shields.io/badge/Data-SQLite-003B57?logo=sqlite&logoColor=white)
![Status](https://img.shields.io/badge/Status-Active%20development-9B6B8A)

</div>

---

## Project status

Técnico Pro is an IT operations and service-management workspace developed by **RTO Studio**.

> **Important:** GitHub's default `main` branch currently preserves the initial product scaffold. The current application implementation is being developed in [`feat/complete-bilingual-ui`](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui), based on the desktop-safe bootstrap milestone. Its integration is tracked in [Pull Request #22](https://github.com/rtostudioco/tecnico-pro/pull/22), which remains a draft. The current product branch is the best place to review the active code and documentation.

The project is not yet a production release. There are no signed public installers or stable downloadable builds. Automated CI artifacts are temporary validation outputs, not public releases.

## What we are building

A local-first operational workspace for IT teams that need to coordinate support, assets, field work and technical knowledge in one system.

| Area | Scope |
|---|---|
| **Service Desk** | Tickets, priorities, assignment, status and internal notes |
| **IT Assets** | Equipment inventory, ownership and lifecycle |
| **Work Orders** | Preventive/corrective work and technician assignment |
| **Maintenance** | Asset maintenance history and service traceability |
| **Knowledge Base** | Searchable technical procedures and controlled publishing |
| **Operations** | Command center, reports, SLA metrics and activity |
| **Identity & Audit** | Roles, sessions, user administration and audit events |
| **AI Assist** | Optional Dify-backed analysis with human review |
| **Desktop** | Electron shell with local Next.js runtime and SQLite storage |

The goal is straightforward: give technicians and IT administrators visibility, traceability and safer operational workflows without making a cloud service mandatory for core local use.

## Current engineering direction

- **Application:** Next.js 15, React 19 and TypeScript.
- **Data:** Prisma ORM and SQLite.
- **Desktop:** Electron with Windows NSIS and Linux AppImage/DEB packaging candidates.
- **AI:** optional Dify integration through a server-side adapter; credentials are not exposed to the browser.
- **Quality:** Windows and Ubuntu GitHub Actions covering type checks, production build, database bootstrap/rollback and packaged desktop smoke tests.
- **Languages:** English (US) default for new installations, with Spanish available and preference persistence.

## Validation snapshot

The [last completed quality-gate run](https://github.com/rtostudioco/tecnico-pro/actions/runs/46803438600) passed on Windows and Ubuntu. It includes:

- TypeScript and production build.
- Dependency advisory audit.
- Prisma baseline and migration checks.
- SQLite backup/restore smoke tests.
- Desktop bootstrap and first-administrator integration.
- Windows installer build, silent per-user install, authenticated startup and uninstall smoke test.
- Linux AppImage/DEB package creation and authenticated launch smoke tests.

**What this does not prove:** physical-device acceptance, signed distribution, a system-wide Linux DEB installation, upgrade over a real existing user database, or long-term backup recovery. Those remain open release gates.

## Product principles

1. **Local-first operations.** Keep core workflows usable without depending on an external AI service.
2. **Human authority.** AI output is advisory; technicians approve operational decisions.
3. **Security by design.** Keep credentials server-side, use authenticated sessions and audit sensitive actions.
4. **Data protection.** Back up before migrations and verify restore paths.
5. **Operational clarity.** Prefer traceable workflows over opaque automation.

## Explore the active implementation

- [Current source branch](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui)
- [Product overview and platform status](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui/app/product)
- [User guide](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/USER-GUIDE.md)
- [Installation guide](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/INSTALLATION.md)
- [Architecture](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/ARCHITECTURE.md)
- [Desktop CI validation](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/DESKTOP-CI-VALIDATION.md)
- [Physical-device acceptance checklist](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/PHYSICAL-DEVICE-ACCEPTANCE.md)
- [Release plan](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/RELEASE-PLAN.md)
- [Open development PR #22](https://github.com/rtostudioco/tecnico-pro/pull/22)

## Getting involved

The active implementation is evolving and is not yet ready for production deployment. Before testing it, review the installation and security documentation on the active branch. Use synthetic data only; do not put real customer information into an experimental build.

Bug reports and focused technical feedback are welcome through [GitHub Issues](https://github.com/rtostudioco/tecnico-pro/issues). Please include reproduction steps, operating system, application version/commit and sanitized logs. Never attach secrets, database files or personal customer data.

## About

Built by **RTO Studio** — *IT that Works_Systems that Scale*.

**Técnico Pro** is under active development. Licensing, supported platform versions and public distribution terms will be defined before the first stable release.
