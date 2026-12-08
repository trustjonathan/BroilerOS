# Phase 3 — Supabase CLI and Migration Workflow

**Status:** Repository tooling implemented; local Docker/database verification pending  
**Repository:** trustjonathan/BroilerOS  
**Branch:** gpt-branch  
**CLI:** Supabase CLI 3.5.0 (pinned)  
**Runtime:** Node.js 22.23.5 via Volta  
**Scope:** Tooling and migration discipline only. No application schema is created in this phase.

## 1. What this phase establishes

BroilerOS uses Supabase-managed PostgreSQL. Database changes must be reproducible from a fresh clone and reviewable in Git.

The repository now contains:

- supabase/config.jsonc: shared local CLI configuration.
- supabase/migrations/: ordered SQL migration history; currently contains guidance only, not application migrations.
- Root npm scripts that invoke the exact Supabase CLI version.
- A GitHub Actions check that validates the Supabase config when relevant files change.

The Supabase CLI is pinned using npx --yes supabase@3.5.0. This keeps the CLI version consistent without adding it to the production backend dependencies or changing the application's runtime dependency graph. Upgrade the pin only as a deliberate maintenance change, with a review of the CLI release notes and a successful local reset.

## 2. Prerequisites on Windows

1. Use the repository's Node.js version through Volta:

        volta run --node 22.23.5 node --version
        volta run --node 22.23.5 npm --version

2. Install Docker Desktop for Windows and start it before starting the local Supabase stack.
3. Ensure Docker Desktop is using Linux containers and is healthy.
4. Allow sufficient memory for the Supabase services. Supabase documentation recommends at least 7 GB RAM for the full local stack.
5. Open PowerShell at E:\PROJECTS\BroilerOS, the repository root. Do not run the root Supabase scripts from backend/.

Docker is required for the normal local Supabase stack. CLI configuration validation does not require Docker.

## 3. First-time setup and verification

Run from the repository root:

        volta run --node 22.23.5 npm run supabase:version
        volta run --node 22.23.5 npm run supabase:validate

Expected CLI version: **3.5.0**.

After Docker Desktop is running:

        volta run --node 22.23.5 npm run db:start
        volta run --node 22.23.5 npm run db:status
        volta run --node 22.23.5 npm run db:reset
        volta run --node 22.23.5 npm run db:lint
        volta run --node 22.23.5 npm run db:stop

| Script | Purpose | Safety |
| --- | --- | --- |
| supabase:version | Runs the pinned CLI and prints its version | Read-only |
| supabase:validate | Validates the committed local config | Read-only |
| db:start | Starts local Supabase containers and applies local migrations/seed if present | Local only |
| db:status | Reports local service status and local connection details | Local only; do not paste secrets or local credentials publicly |
| db:reset | Recreates the local database and reapplies all local migrations and seed files | Destructive to local database only |
| db:lint | Checks the local database for SQL issues | Local only |
| db:stop | Stops local Supabase services | Local only; data normally persists unless reset/no-backup is used |

At this stage there are no application migrations and no seed file. A clean local reset should therefore complete without creating BroilerOS application tables. Supabase's own platform schemas and services are part of the local stack; do not mistake those for application schema.

If db:start fails, check Docker Desktop first, then inspect db:status and the CLI error. Do not delete Docker volumes or run supabase stop --no-backup as a troubleshooting shortcut; it discards local database state.

## 4. Migration creation and review

Create a new migration only after the relevant database design and security rules are approved:

        npm run db:migration:new -- create_descriptive_change

The CLI creates a timestamped SQL file in supabase/migrations/. Write and review the SQL; creating the file alone does not make the schema change.

Required review sequence:

1. Confirm the change is within the approved phase and has a corresponding specification.
2. Inspect foreign keys, uniqueness, check constraints, indexes and transaction boundaries.
3. For private tables, include RLS enablement and reviewed policies in the same appropriately scoped change.
4. Check whether existing rows require a safe backfill and whether the operation can lock or rewrite a large table.
5. Test the entire history from an empty local database:

        npm run db:reset
        npm run db:lint

6. Run SQL tests and application tests relevant to the change.
7. Review the final SQL diff and commit the migration with its tests and documentation.

Never edit a migration after it has been applied to a shared environment. If a mistake is found, create a new corrective migration. Do not use IF NOT EXISTS indiscriminately to hide schema drift or make a broken migration appear successful.

## 5. Migration history and recovery

Supabase records applied migration versions in its managed migration history table. The CLI compares the committed migration files with that history.

Useful commands (after the local stack is running):

        npx --yes supabase@3.5.0 migration list
        npx --yes supabase@3.5.0 db lint

Rules:

- Do not manually insert, update or delete rows in the migration history table.
- Do not delete a migration file that has been applied to a shared environment.
- Do not rewrite migration timestamps to make histories line up.
- Use supabase migration repair only after diagnosing a genuine history mismatch, documenting the cause and reviewing the exact repair.
- Prefer a new forward migration for schema corrections. A production rollback can be unsafe when data has been written using the new schema.

## 6. Environment separation and hosted projects

There are three distinct environments:

| Environment | Purpose | Database |
| --- | --- | --- |
| Local | Developer work and automated database tests | Supabase CLI local PostgreSQL containers |
| Development/staging | Shared integration and pre-release testing | Dedicated non-production Supabase project |
| Production | Live farmer data | Separate production Supabase project |

The current repository is **not linked to any hosted Supabase project**. No project reference or database password has been invented or committed.

When the correct remote projects are provisioned in a later phase:

1. Authenticate the CLI with npx --yes supabase@3.5.0 login. The CLI stores its access token in the operating system's credential store where available; never commit it.
2. Link only the intended environment, using its real project reference:

        npx --yes supabase@3.5.0 link <development-project-ref>

3. Confirm the target with npx --yes supabase@3.5.0 projects list and migration status. Do not rely on memory of which project is linked.
4. Review the remote migration list and schema state before the first push. If the remote already contains objects, reconcile them deliberately; do not blindly push.
5. Preview pending migrations:

        npx --yes supabase@3.5.0 db push --dry-run --remote

6. Review the exact target and SQL. Apply only after explicit human approval:

        npx --yes supabase@3.5.0 db push --remote

7. Repeat the same controlled process for production, using a separate project reference and production approval.

The CLI's hosted-change confirmation is an additional safeguard, not a replacement for reviewing the target and migration diff. Do not put SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD, database URLs, service-role keys or other credentials in Git, frontend variables, documentation or screenshots.

## 7. Destructive command policy

- npm run db:reset targets the local stack because no remote flag is supplied. It deletes local database data and rebuilds from migrations.
- Never add a convenience script for db reset --remote, db reset --linked or any remote reset.
- Never use remote reset against production. It drops user-created remote database objects and is not a migration rollback mechanism.
- Never run a hosted migration push merely to see what happens. Use --dry-run first.
- Never use a production database as the first place to test a migration.

## 8. Seed data policy

No supabase/seed.sql is present or configured at this stage. Add a seed file only when deterministic synthetic data is required for a defined development or test workflow.

Seed data must:

- Be synthetic and clearly distinguishable from real farmer data.
- Never contain real names, phone numbers, email addresses, farm details, credentials or production exports.
- Avoid silently creating sample farms or batches in a farmer's real account.
- Be repeatable after a clean local reset.

Production farmer data is never loaded from the local seed file.

## 9. Database TypeScript types

Database type generation is deferred until the first approved schema exists. After schema implementation begins, generate types from the local database and decide a single committed output location (for example, a backend database-types module). The generation command and CI drift check must be added with that first schema, not before it.

Generated types describe database shape; they do not replace request validation, service authorization, RLS policies or domain validation.

## 10. GitHub Actions and Render

The GitHub Actions workflow added in this phase validates the Supabase configuration with the pinned CLI. It does not start Docker, apply migrations to a hosted project, access secrets or deploy a database change.

Render will continue to deploy the Fastify backend from GitHub in a later phase. Render deployment must not run Supabase schema migrations implicitly on every application start. Database migration deployment is a separate controlled operation with explicit environment selection and approval. No Render secret or hosted database URL is required for Phase 3.

## 11. Phase 3 exit checklist

Phase 3 is complete only when all of the following have evidence:

- [ ] Pinned CLI reports version 3.5.0.
- [ ] Supabase config validation passes.
- [ ] Docker Desktop starts the local Supabase stack successfully.
- [ ] Local service status is healthy.
- [ ] A clean local db reset succeeds.
- [ ] Local db lint completes successfully.
- [ ] Local stack stops cleanly.
- [ ] Frontend typecheck/build and backend typecheck/tests/build still pass.
- [ ] No hosted Supabase project was changed during this phase.

The repository configuration and documentation are committed, but this phase remains open until the local verification output is reviewed.

## 12. Official references

- Supabase CLI installation and local setup: https://supabase.com/docs/guides/local-development/cli/getting-started
- Supabase local development workflow: https://supabase.com/docs/guides/local-development/cli-workflows
- Supabase CLI config formats: https://supabase.com/docs/guides/local-development/cli/config-formats
- Supabase configuration validation: https://supabase.com/docs/reference/cli/supabase-config
- Supabase database push and migration history: https://supabase.com/docs/reference/cli/introduction
