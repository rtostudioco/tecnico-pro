# Contributing to Técnico Pro

Thanks for taking an interest in Técnico Pro.

## Project status

The default `main` branch currently preserves the initial scaffold. Active application development is happening in [`feat/complete-bilingual-ui`](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui), with its current desktop-safe bootstrap foundation and open [PR #22](https://github.com/rtostudioco/tecnico-pro/pull/22).

Before making changes, read the [active branch README](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/README.md), installation guide and architecture notes. Do not assume that setup instructions from the initial scaffold apply to the current application.

## Principles

- Keep core ITSM workflows local-first.
- Treat Dify as an optional server-side integration.
- Keep AI recommendations advisory; require human approval for consequential actions.
- Never expose secrets in client-side code or logs.
- Preserve existing user databases and runtime secrets during upgrades.
- Use synthetic data in development and tests.
- Keep changes focused and document operational trade-offs.

## Before opening a pull request

1. Explain the problem and the user-visible impact.
2. Describe the implementation and any migration or compatibility implications.
3. Add or update automated tests for changed behavior.
4. Run the relevant checks from the active branch documentation.
5. Update user or engineering documentation where behavior changes.
6. Remove credentials, customer data, local databases, backups and generated installers from the diff.

## Pull request expectations

- One coherent change per pull request.
- Include reproduction steps for bug fixes.
- Include screenshots for meaningful UI changes, using synthetic data.
- Call out untested platforms and manual acceptance requirements.
- Do not claim physical-device validation based only on CI.
- Do not publish releases or signed installers as part of an unapproved change.

By contributing, you agree that your contribution may be reviewed and incorporated under the project's licensing terms, which will be clarified before the first stable public release.
