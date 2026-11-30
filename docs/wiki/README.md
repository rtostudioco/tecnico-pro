# Técnico Pro — project handbook

This folder is the version-controlled documentation hub for the project. It complements the GitHub README and is maintained alongside the source code so that implementation and documentation can evolve together.

## Start here

- [Product overview](../../app/product)
- [User guide](../USER-GUIDE.md)
- [Installation](../INSTALLATION.md)
- [Architecture](../ARCHITECTURE.md)
- [Desktop shell and runtime](../ELECTRON-DESKTOP-SHELL.md)
- [Release plan](../RELEASE-PLAN.md)
- [Release checklist](../RELEASE-CHECKLIST.md)
- [Desktop CI validation report](../DESKTOP-CI-VALIDATION.md)
- [Physical-device acceptance checklist](../PHYSICAL-DEVICE-ACCEPTANCE.md)

## Handbook map

| Subject | Reference |
|---|---|
| Product scope and modules | [README](../../README.md#at-a-glance) |
| Local setup | [Installation guide](../INSTALLATION.md) |
| Application structure and data flow | [Architecture](../ARCHITECTURE.md) |
| Using the workspace | [User guide](../USER-GUIDE.md) |
| Electron startup, database bootstrap and shutdown | [Desktop shell](../ELECTRON-DESKTOP-SHELL.md) |
| Supported platforms and release gates | [Release plan](../RELEASE-PLAN.md) |
| Pre-release acceptance criteria | [Release checklist](../RELEASE-CHECKLIST.md) |
| Automated Windows/Linux desktop packaging evidence | [Desktop CI validation](../DESKTOP-CI-VALIDATION.md) |
| Real-device Windows install, persistence and uninstall testing | [Physical-device acceptance](../PHYSICAL-DEVICE-ACCEPTANCE.md) |

## Documentation policy

- Document behavior that exists in the repository; label planned capabilities as planned.
- Never publish credentials, customer records, production database files or private backups.
- Keep installation and recovery instructions conservative and explicit.
- Treat CI artifacts as test candidates, not as public releases.
- Update this index when a new guide is added.

## GitHub Wiki

GitHub's separate Wiki repository is not exposed by the connected repository editing interface in this session. This in-repository handbook provides the same navigable documentation structure without pretending that GitHub Wiki has been enabled.
