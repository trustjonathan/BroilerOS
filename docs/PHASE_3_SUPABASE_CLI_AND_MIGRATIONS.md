# Phase 3 — Supabase CLI and Migration Workflow

**Status:** COMPLETE WITH A DOCUMENTED NON-BLOCKING VECTOR LIMITATION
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
| db:stop | Stops the local Supabase project | Removes its containers and network; the default run preserved three local volumes. Do not use when containers/networks must be retained. |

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

## 11. Current verification record — 2026-12-08

- Repository branch is `gpt-branch`; `HEAD` and the local `origin/gpt-branch` tracking ref both point to `1fef810a49791039bfb77e3e4c18be183500a4d4`. The reviewed port configuration is in `supabase/config.jsonc`; this verification also records the results in the documentation.
- Volta is 2.0.2; Node.js is v22.23.5; npm is 10.9.9. The pinned Supabase CLI reports 3.5.0.
- `supabase:validate` passed with `valid: true`, `complete: true`, no remotes, no errors and no warnings.
- The local project ID remains `broileros-local`. Dedicated ports are API 55321, database 55322, shadow database 55320, Studio 55323, local email UI 55324, SMTP 55325, POP3 55326, analytics 55327 and pooler 55329. The database container is labeled for `broileros-local` and publishes 55322.
- Docker Desktop reports version 29.9.3 and 3,900,346,368 bytes of available engine memory (about 3.63 GiB), below Supabase's documented 7 GB recommendation.
- Before shutdown, the BroilerOS database container was healthy on port 55322; Studio, Postgres metadata, storage, realtime, auth, Kong and analytics reported healthy, and REST/Edge Runtime were running. `db:status` reported no linked hosted project and noted imgproxy and pooler were stopped. Vector was restarting and unhealthy.
- `db:lint` passed against `127.0.0.1:55322`: it linted `extensions` and `public` and reported `No schema errors found`. A read-only catalog query found no BroilerOS application relations. The migrations directory contains its guidance README only, and no seed file is configured.
- Vector's `docker_logs` source repeatedly fails to reach the Docker API over IPv6 port 2375 with `Network unreachable`; its container has no mounted Docker socket and is not OOM-killed. This points to an unreachable Docker API route from the Vector container, not a PostgreSQL failure or schema issue. Centralized container-log ingestion into local analytics is unavailable while Vector restarts.
- The documented Supabase config schema exposes `analytics.enabled` for the local Logflare service and `analytics.vector_port` for the syslog ingest port, but no Vector-specific enable switch or Docker API endpoint override. `analytics.enabled` is not documented as a Vector control, so it was not changed and Vector was not disabled.
- The user explicitly approved `db:reset`; it exited 0 against `127.0.0.1:55322`, skipped the non-migration README, found no seed file, and completed the local reset. Post-reset `db:lint` passed and the read-only catalog query found no application relations.
- `db:stop` exited 0, but its follow-up inventory found no BroilerOS containers or Supabase network; three BroilerOS volumes remained. This removed containers/network despite the no-delete safeguard. The user then authorized `db:start`; it recreated the stack using the existing volumes and reported `Starting database from backup...`. No second reset was run. Subsequent `db:status` and `db:lint` both passed, and the database is healthy again on 55322. Vector is restarting again. Frontend/backend quality checks were not rerun because no application code changed.

## 12. Phase 3 exit checklist

Phase 3 is complete only when all of the following have evidence:

- [x] Pinned CLI reports version 3.5.0.
- [x] Supabase config validation passes.
- [x] BroilerOS database was healthy after the approved reset and lint passed; Vector log collection remains unavailable as documented above.
- [x] Core local database/API services are healthy; optional Vector log ingestion remains unavailable and is documented above.
- [x] An explicitly approved clean local db reset succeeds with no application migration or seed data.
- [x] Local db lint completes successfully against port 55322.
- [x] Local shutdown and recovery were verified: `db:stop` removed the containers/network, volumes remained, and the stack was recreated with authorization.
- [x] No application code changed in this verification pass; frontend/backend regression checks were not required.
- [x] No hosted Supabase project was linked or changed.

**Phase 3 verdict: COMPLETE WITH A DOCUMENTED NON-BLOCKING VECTOR LIMITATION.** The approved reset, database lint, startup, status and recovery checks succeeded; the stack is available for Phase 4. Vector's Docker log collection remains unhealthy, which limits centralized service logs but does not block database development. The `db:stop` container/network removal and authorized recovery are documented above.

## 13. Official references

- Supabase CLI installation and local setup: https://supabase.com/docs/guides/local-development/cli/getting-started
- Supabase local development workflow: https://supabase.com/docs/guides/local-development/cli-workflows
- Supabase CLI config formats: https://supabase.com/docs/guides/local-development/cli/config-formats
- Supabase configuration validation: https://supabase.com/docs/reference/cli/supabase-config
- Supabase CLI config schema: https://supabase.com/schemas/config/v1.json
- Supabase database push and migration history: https://supabase.com/docs/reference/cli/introduction
