# Prisma migration baseline and safe adoption

## What changed

Técnico Pro now has a committed SQLite baseline at `prisma/migrations/0001_baseline/migration.sql`. Future schema changes must be added as new, reviewed migration directories. Do not edit an already released migration.

## Prepare or upgrade a database

```bash
npm run db:migrate
```

The preparation runner is deliberately conservative:

1. Runs SQLite integrity validation and inspects the database's migration history.
2. For a fresh database, deploys the committed baseline with Prisma Migrate.
3. For an existing database without migration history, compares the exact application table and column layout against the baseline.
4. If and only if the legacy layout matches, creates a verified pre-baseline backup, marks the baseline as already applied, and deploys pending migrations. It does not recreate the existing tables or records.
5. If schema drift, unexpected tables, or ambiguous migration history are found, it stops without attempting a schema change.

The baseline adoption path stores the safety backup in `TP_BACKUP_DIR` when set, otherwise `backups/`. Keep backups off-device as part of the operational backup policy.

## Important operating rules

- Stop the application and all database writers before running migrations.
- Back up `.env` and secrets separately; they are not stored in SQLite.
- Test migrations against a copy of the real database before a production upgrade.
- Do not run `prisma db push` against a desktop user's database.
- Do not mark the baseline applied manually unless the exact schema has been reviewed.
- If a database is rejected, preserve it unchanged and investigate its schema. Do not delete tables to force an upgrade.

## Scope and limitations

The baseline is for the current schema only. It does not itself provide automatic rollback for future schema migrations. Desktop launch integration must take a pre-upgrade backup, run this migration preparation step before starting Next.js, validate SQLite integrity afterward, and restore the backup if a migration fails. The Electron runtime and installer are not included in this milestone.
