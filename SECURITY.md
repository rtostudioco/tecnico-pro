# Security Policy

## Supported development line

Técnico Pro is under active development. There is no stable production release yet. Security fixes are prioritized for the active implementation branch and its open pull requests.

## Reporting a vulnerability

Please do not publish exploitable details in a public issue or pull request.

1. Check the repository's **Security** tab for private vulnerability reporting.
2. If private reporting is unavailable, contact the maintainer through the [RTO Studio GitHub profile](https://github.com/rtostudioco) and request a private channel.
3. Include the affected commit or branch, impact, reproduction steps and any mitigations you have identified. Remove secrets and personal/customer data from all evidence.

Please allow time for triage and coordinated remediation before public disclosure.

## Scope and safe testing

- Test only systems and data you own or are explicitly authorized to assess.
- Use synthetic customer, ticket and asset records.
- Do not access, modify or export another user's data.
- Do not include API keys, passwords, session cookies, SQLite databases or runtime secret files in reports.

## Current release limitations

Desktop CI artifacts are unsigned, temporary validation outputs. They are not stable public releases and should not be used to store production or customer data.
