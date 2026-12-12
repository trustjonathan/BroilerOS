# BroilerOS SQL migrations

This directory is the source of truth for application database schema changes.

## Naming

Create migrations from the repository root:

    npm run db:migration:new -- descriptive_change_name

The Supabase CLI generates the timestamped SQL filename. Keep names short, specific, lowercase and underscore-separated.

## Required migration discipline

1. Inspect the current schema, approved database specification and relevant security rules before writing SQL.
2. Keep each migration focused on one coherent change.
3. Review SQL for data loss, locking, indexes, constraints, RLS behavior and backward compatibility.
4. Do not include credentials, personal data, real farmer records or environment-specific IDs.
5. Apply the complete migration history to a clean local database with npm run db:reset.
6. Run npm run db:lint and the relevant database tests.
7. Commit the migration and tests together.
8. Once a migration has been applied to a shared environment, never edit or delete it. Add a new corrective migration.
9. Keep migrations forward-only. A rollback is a separately reviewed forward migration that restores a safe prior state; do not assume every production change can be automatically reversed.
10. Never manually edit Supabase's migration history. Use migration repair only for an exceptional, reviewed reconciliation.

## Current state

The repository currently contains these application migrations:

- `20261211180923_private_auth_sessions.sql` — private session registry foundations.
- `20261212120000_farm_and_location_schema.sql` — versioned administrative units and owner-scoped farms (6b1).
- `20261212120100_house_schema.sql` — owner-scoped houses and per-farm name uniqueness (6b1).

Feature 6b1 is verified in the current feature spec; its build-plan item remains unchecked until the feature is completed. These migrations are local repository schema only: no hosted migration deployment or production UBOS data is included. Batch schema and active-house isolation remain planned for 6b2; farm and house API workflows remain planned for Feature 7.

No seed file is configured. Add only deterministic synthetic fixtures when a specific test or development need has been approved. Never seed production with sample farmer records.
