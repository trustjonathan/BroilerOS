# Feature: Farm and house domain schema

**From build-plan:** feature 6b1
**Build attempt:** 1
**Branch:** feature/farm-and-house-domain-schema
**Status:** verified

## Goal

Establish the first persisted farm and house schema for owner-only access. Add reviewed PostgreSQL migrations, constraints, grants, RLS policies, and synthetic authorization tests for farms and houses without implementing farm/house HTTP routes or batch lifecycle behavior.

## In scope

- Add versioned Uganda administrative-unit reference tables with hierarchy, source metadata, and active/retired state.
- Add a `farms` table with one owner account, normalized display name, location references, description, archived state, and server timestamps.
- Add a `houses` table with a non-null farm relationship, normalized unique name within a farm, optional positive planned capacity, archived state, and server timestamps.
- Prevent cross-farm house relationships and cross-owner location writes through foreign keys and RLS.
- Set `owner_user_id` from `auth.uid()`-backed owner relationships rather than client-provided role or owner fields.
- Add PostgreSQL grants and RLS policies for owner reads and writes.
- Add focused migration tests for clean reset, RLS, owner isolation, house uniqueness, location hierarchy, archived state, capacity, and cross-farm/cross-account rejection.
- Update directly related database documentation and implementation log with implemented schema and remaining route/API work.

## Out of scope

- Farm or house HTTP routes and frontend/API adapters.
- Batch tables, batch creation, completion, or active-batch concurrency.
- Account lifecycle routes, CSRF, auth-specific rate limits, and frontend session startup.
- Shared-farm membership, ownership transfer, support access, and admin permissions.
- Permanent farm/house deletion, house merging, or poultry stocking-density enforcement.
- Marketplace listings, financial records, daily records, notifications, or audit events.
- Production hosted migration deployment.

## Build loop

- Work on `feature/farm-and-house-domain-schema`.
- `workflow.stepReview` is `feature`: review one packet after all implementation steps.
- `workflow.checkpointCommits` is disabled; do not create per-step checkpoint commits.
- Run backend tests, backend typecheck/build, root frontend typecheck/build, `npm run db:lint`, local migration reset/test evidence, and `git diff --check` as applicable.
- Run `npm run db:reset` only with separate explicit approval.
- Stop for review after the spec.

## Build steps

- [x] Add administrative-unit reference and farm schema migration.
  **Done when:** a forward-only migration defines a versioned administrative-unit hierarchy and a `farms` table with owner identity, stable location references, validated name/description fields, archive state, indexes, timestamps, constraints, RLS, and browser-role/owner grants; focused migration tests pass on a clean local database.

- [x] Add house schema and owner-scope migration.
  **Done when:** a forward-only migration defines `houses` with a non-null farm foreign key, case-insensitive per-farm normalized name uniqueness, nullable positive planned capacity, archive state, timestamps, indexes, RLS, and grants; synthetic tests prove same-farm duplicate names fail and cross-farm/cross-account writes are denied.

- [x] Add RLS and cross-ownership authorization verification.
  **Done when:** local synthetic tests run as `anon`, `authenticated`, and request-scoped owner identities where applicable, and prove owners can access only their own farm/house rows, non-owners cannot read or mutate them, archive state is enforced, and browser roles receive no direct privileged bypass.

- [x] Document and verify the 6b1 foundation.
  **Done when:** database/auth docs describe the farm/house schema, server-derived ownership, location references, archive behavior, RLS/grants, migration/reset evidence, and remaining 6b2/batch and Feature 7 route work; backend/frontend gates, `db:lint`, focused migration tests, and `git diff --check` pass or unavailable signals are named explicitly.

## Files / areas

- `supabase/migrations/` for one or more forward-only farm/house/schema migrations.
- `supabase/seed.sql` only if a separately approved synthetic or test-only seed is required; never include real farmer data or secrets.
- `backend/tests/unit/` or a new focused database test area for migration/RLS contract checks.
- `docs/DATABASE_WORKFLOW.md`, `docs/FARM_SETUP_SPECIFICATION.md`, `docs/SECURITY_ARCHITECTURE.md`, `docs/BACKEND_STRUCTURE_AND_AUTH_FLOW.md`, `backend/README.md`, and `docs/IMPLEMENTATION_LOG.md` for implemented boundaries and remaining work.

## Data / contracts

- One farm belongs to exactly one authenticated owner account through `owner_user_id`.
- Farm names are trimmed, 2-80 characters, and need not be unique across owners or within an owner's farms.
- District/city identity is required for farm creation and uses a stable administrative-unit identifier. Lower-level sub-county/division, parish/ward, and village/cell references are optional and must belong to the preceding approved hierarchy.
- Administrative-unit rows retain source/version and refresh metadata and an active/retired state. Free-text location values are not substitutes for stable identifiers.
- Farm description is plain text, at most 500 characters.
- A farm may have zero houses and is archived rather than hard-deleted.
- A house belongs to exactly one non-deleted farm by a non-null foreign key.
- House names are trimmed, 1-40 characters, case-insensitive, and unique only within the same farm.
- Planned capacity is `null` or a positive whole number and is descriptive planning data, not a stocking-density enforcement rule.
- Houses are archived rather than hard-deleted; no batch or operational history table is added in 6b1.
- Server timestamps and actor fields are server-controlled. Route bodies cannot set owner, role, privilege, audit actor, or archived operational authority.
- RLS uses `auth.uid()` or an equivalent verified request identity plus the owner relationship; backend service authorization remains defense in depth.
- Every migration is forward-only, parameter-free, reviewed for grants/indexes/locking, and tested on a clean local database.

## Testing

- Add focused migration/SQL tests for clean migration history and the exact tables, constraints, indexes, grants, RLS, and expected role behavior.
- Add synthetic `auth.uid()` assertions for owner, non-owner, cross-account, cross-farm, duplicate-house-name, capacity, archive, and location-hierarchy cases.
- Keep test identities, units, and names synthetic; do not import real farmer data or secrets.
- Run `npm --prefix backend test`, `npm --prefix backend run typecheck`, `npm --prefix backend run build`, `npm run typecheck`, `npm run build`, `npm run db:lint`, and `git diff --check`.
- Use `npm run db:reset` only after a separate explicit approval to recreate local database state.
- Do not claim live UBOS import, hosted migration, or real provider identity until observed locally or in an approved hosted environment.

## Notes for the AI

- Reuse Supabase CLI and PostgreSQL migrations only; do not add an ORM or competing migration framework.
- Use request-scoped Supabase access for ordinary operations and server-owned privileges only for narrowly approved migrations or functions.
- Put ownership in `owner_user_id` and enforce it in both RLS and later service logic.
- Use normalized/case-folded house names and database unique constraints, not frontend-only uniqueness checks.
- Make cross-farm references impossible through foreign keys/composite constraints where relationship boundaries require them.
- Archive operational entities rather than hard-delete; do not add cascade deletion for farm or house history.
- Defer batch occupancy, batch lifecycle, daily records, farm/house routes, and all provider/UI adapters to 6b2 and later features.

## Open questions

- The approved UBOS source snapshot and exact import/refresh process are not supplied in the repository. 6b1 may add the versioned hierarchy schema and synthetic test units, but production seed/import values require a separately reviewed UBOS snapshot and source-date decision before live onboarding writes.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":8404,"specSha256":"c7fee4a0d34fc3f446bc956dcf7e6d039f29727e55ead792d4abc335e27e333b","branch":"refs/heads/feature/farm-and-house-domain-schema","head":"5825ef5ccc7c7b948f0f838902df147031c235dc","baseRef":"refs/heads/main","baseCommit":"f5185368b4f09604114b86bc0cd097ac60b7428f","sourceTree":"86e29a1acf6f3afcb66580bef61bc0376d5c5eab","landing":"local-merge","absentOptional":[]} -->

## Findings

### 6b1/F-17 [P2] closed - Migration README incorrectly says application migrations are absent

**File:** supabase/migrations/README.md:28
**Found:** 2026-12-12 by independent audit addendum (scope: current; lenses: quality)
**Why it matters:** At the reviewed target, the README says no application SQL migrations exist, but the target adds `20261212120000_farm_and_location_schema.sql` and `20261212120100_house_schema.sql`. This stale status contradicts the migration directory and directly related feature documentation.
**Suggested fix:** Replace the no-migrations statement with an accurate 6b1 local-schema status naming the two migrations and stating that production UBOS data, routes, batch schema, and hosted deployment remain outside this checkpoint. No current requirement or behavior would be lost.
**Resolution:** Re-examined in the 2026-12-12 Phase B independent review. `supabase/migrations/README.md` now lists the current 6b1 migrations, names the remaining 6b2 and Feature 7 work, and contains no contradictory no-migrations statement. Confirmed closed.

## Independent review


**Status:** passed
**Target commit:** 5825ef5ccc7c7b948f0f838902df147031c235dc
**Base commit:** f5185368b4f09604114b86bc0cd097ac60b7428f
**Base ref:** origin/main
**Spec hash:** c7fee4a0d34fc3f446bc956dcf7e6d039f29727e55ead792d4abc335e27e333b
**Prepared by:** copilot
**Builder model:** gpt-6-luna
**Requested reviewer:** copilot
**Requested model:** runtime default (exact model not known until reviewer starts)
**Requested execution:** automatic
**Requested at:** 2026-12-12T17:46:57.477+03:00
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** copilot
**Reviewer model:** mai-code-2-flash
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-12T17:47:22.608+03:00
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

### Commands

- `git diff --check f5185368b4f09604114b86bc0cd097ac60b7428f..5825ef5ccc7c7b948f0f838902df147031c235dc`: pass
- `npm run typecheck`: pass
- `npm run build`: pass
- `npm --prefix backend test`: pass (48 tests)
- `npm --prefix backend run typecheck`: pass
- `npm --prefix backend run build`: pass
- `npx --offline supabase@3.5.0 db lint`: unavailable (Docker Desktop paused)
- `npx --offline supabase@3.5.0 test db`: unavailable (Docker Desktop paused)

### Evidence

- Freshness: HEAD and target are `5825ef5ccc7c7b948f0f838902df147031c235dc`; `origin/main` merge base is `f5185368b4f09604114b86bc0cd097ac60b7428f`; the current spec SHA-256 matches `c7fee4a0d34fc3f446bc956dcf7e6d039f29727e55ead792d4abc335e27e333b`; only `blueprint/context/review.md` and `blueprint/context/findings.md` differ from the target.
- Delta: 11 files across migrations, migration and SQL tests, package script metadata, spec/build-plan, and database/security documentation.
- SQL review: owner-derived farm identity, owner RLS/grants, cross-farm house isolation, archive triggers, positive capacity, case-insensitive house uniqueness, and location hierarchy constraints are present.
- Re-examined F-17 and confirmed the README repair; no new P0 or P1 finding was introduced by the target delta.

### Findings

- F-17 closed
- F-15 [P2] open
- F-16 [P2] open
- No new P0 or P1 findings

### Remaining risk

- Supabase database lint and live SQL tests could not run because Docker Desktop is paused; migration behavior remains locally unexecuted in this review.
