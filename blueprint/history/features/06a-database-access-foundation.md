# Feature: Database access foundation

**From build-plan:** feature 6a
**Build attempt:** 1
**Branch:** feature/database-access-foundation
**Status:** verified

## Goal

Establish the server-only, request-scoped database access boundary required by later farm and domain workflows. Add a repository-native Supabase client factory, a narrow repository contract pattern, explicit normal-versus-privileged client separation, and focused test coverage that proves untrusted request identity is never used as database identity.

## In scope

- Add a request-scoped Supabase client factory for ordinary PostgreSQL operations.
- Derive database bearer identity from the server-verified provider access token or an existing verified request identity context, never from a request body or browser-supplied user ID.
- Reject request-scoped client creation when the verified access token is missing or malformed.
- Keep privileged Supabase access server-only and limited to approved session/credential operations; ordinary domain repositories must not receive or use the privileged client.
- Add a small repository boundary/factory pattern used by Fastify services and repositories, consistent with the existing modular-monolith structure.
- Preserve existing health, session, cookie, refresh, encryption, and logging behavior.
- Add focused unit and integration tests for request-scoped client configuration, missing identity fail closed behavior, repository/client separation, and sanitized database errors.
- Add a non-destructive local database verification harness for future RLS policies, covering the existing private session table and the distinction between `anon`, `authenticated`, and the server process.
- Update directly related backend/database documentation with the implemented access boundary and explicit non-goals.

## Out of scope

- Farm, house, batch, record, finance, marketplace, profile, or admin domain tables.
- RLS policies for later domain tables.
- Farm, house, batch, or record routes and API adapters.
- Registration, sign-in, recovery, CSRF, frontend session startup, and account UI work owned by Feature 5.
- Shared-farm membership, support access, admin permissions, audit products, or notification delivery.
- Production hosted migration deployment.
- Broad refactors or new database repositories with no current route or domain contract.

## Build loop

- Work on `feature/database-access-foundation`.
- `workflow.stepReview` is `feature`: review one packet after all implementation steps.
- `workflow.checkpointCommits` is disabled; do not create per-step checkpoint commits.
- Run backend tests, backend typecheck/build, root frontend typecheck/build, `npm run db:lint`, and `git diff --check` as applicable.
- Run `npm run db:reset` only if the migration/local database verification step requires it, and only with explicit approval.
- Stop for review after the spec.

## Build steps

- [x] Add a request-scoped Supabase client factory and fail-closed identity input.
  **Done when:** ordinary database clients are created with a verified provider token, missing or malformed tokens cannot create a client, browser/service-role secrets are not accepted as request identity, and focused unit tests prove the configuration without live provider credentials.

- [x] Introduce a small repository boundary that separates server services, repositories, and privileged/session clients.
  **Done when:** only repository modules receive a database client, no Fastify route or page component creates a Supabase client directly, ordinary repositories receive only a request-scoped client, and focused tests prove privileged clients cannot be passed through the normal repository factory.

- [x] Add a local database access verification harness for role and RLS boundaries.
  **Done when:** synthetic local checks prove the private session table remains inaccessible to `anon` and `authenticated`, the server process is not accidentally exposed to browser roles, and the harness is runnable without real user data or secrets.

- [x] Document and verify the 6a foundation.
  **Done when:** backend/database docs describe request-scoped identity, repository placement, privileged-client limits, local SQL verification, and remaining 6b domain RLS work; backend tests/typecheck/build, frontend typecheck/build, `db:lint`, and `git diff --check` pass or unavailable signals are named explicitly.

## Files / areas

- `backend/src/auth/provider.ts` for server and privileged Supabase client creation and request-token client setup.
- `backend/src/auth/request-context.ts` for exposing only verified server-derived identity and access token context.
- `backend/src/app.ts` or an existing backend-native plugin/module for wiring the request-scoped database client.
- `backend/src/` domain-independent repository factory/boundary module when implementation evidence requires one.
- `backend/tests/unit/` and `backend/tests/integration/` for client configuration, fail closed behavior, repository boundaries, and safe database errors.
- `docs/DATABASE_WORKFLOW.md`, `docs/BACKEND_STRUCTURE_AND_AUTH_FLOW.md`, `backend/README.md`, and `docs/IMPLEMENTATION_LOG.md` for the implemented access model and remaining domain work.
- `supabase/migrations/` only if an actual migration is required by 6a role/grant verification; no domain schema is added in this subfeature.

## Data / contracts

- The trusted actor source is the verified server request context. It contains the authenticated account subject and verified access token; browser fields such as `user_id`, `owner_id`, `role`, and `is_admin` are not trusted.
- Ordinary repository operations use a Supabase client authorized by the request's verified access token.
- Privileged Supabase access remains server-only and is used only for approved session/provider operations; it is never injected into normal domain repositories or returned to HTTP/DTO code.
- Repository methods receive typed domain inputs and return typed results. They must not accept client-chosen account, owner, role, audit actor, or privilege fields.
- Database failures are not exposed as raw provider or SQL details. Existing safe error and request-ID behavior is preserved.
- No domain table, foreign key, RLS policy, or cross-farm rule is introduced in 6a.
- 6b owns the farm/house/batch schema and domain authorization policies.

## Testing

- Add focused Node test-runner unit coverage for missing/malformed access-token rejection, request-scoped client configuration, and privileged/normal client separation.
- Add focused integration coverage for a protected request receiving no normal repository client until server identity is verified.
- Reuse synthetic credentials and provider responses; never use real secrets or user data.
- Run `npm --prefix backend test`, `npm --prefix backend run typecheck`, `npm --prefix backend run build`, `npm run typecheck`, `npm run build`, `npm run db:lint`, and `git diff --check`.
- If local database execution is used, document the exact synthetic role/query evidence and do not claim hosted migration or live provider behavior.
- Do not run `npm run db:reset` without separate explicit approval.

## Notes for the AI

- Reuse the installed `@supabase/supabase-js` client and existing Fastify modular-monolith patterns.
- Do not add an ORM, connection pool, migration framework, microservice, or competing database abstraction.
- Derive account and ownership scope in services and RLS; never accept those fields from route bodies.
- Parameterize every database operation and preserve fail-closed behavior for missing or invalid server identity.
- Keep privileged credentials server-only, redacted from logs, and out of `VITE_*`, browser state, response DTOs, and source data.
- Keep no-fallback behavior: do not silently return demo data or report success when a repository operation fails.
- Preserve loading, empty, error, refresh, and unavailable behavior only at existing frontend/provider boundaries; this foundation adds no UI behavior.
- Defer actual farm/house/batch schema and RLS policies to 6b.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":8181,"specSha256":"d082d1cb4db8636e180010730bb5d33e06d56ba55111b9043f348705e260a1c1","branch":"refs/heads/feature/database-access-foundation","head":"1926d0378a490ac318d8a54edd465ab5ac2058b7","baseRef":"refs/heads/main","baseCommit":"9e37e57be4d93c40b3705d9dfe5a5fda4c3e7696","sourceTree":"e7e5d1357e6be1e2832e0e1699debdef63a9d47f","landing":"local-merge","absentOptional":[]} -->

## Independent review

# Independent Review

**Status:** passed
**Target commit:** 1926d0378a490ac318d8a54edd465ab5ac2058b7
**Base commit:** 9e37e57be4d93c40b3705d9dfe5a5fda4c3e7696
**Base ref:** origin/main
**Spec hash:** d082d1cb4db8636e180010730bb5d33e06d56ba55111b9043f348705e260a1c1
**Prepared by:** copilot
**Builder model:** unknown (runtime did not expose exact model)
**Requested reviewer:** copilot
**Requested model:** runtime default (exact model not known until reviewer starts)
**Requested execution:** automatic
**Requested at:** 2026-12-12T10:20:52+03:00
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** copilot
**Reviewer model:** unknown (runtime did not expose exact model)
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-12T10:27:45+03:00
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

## Commands

- `npm --prefix backend test`: pass
- `npm --prefix backend run typecheck`: pass
- `npm --prefix backend run build`: pass
- `npm run typecheck`: pass
- `npm run build`: pass
- `npm run db:lint`: pass
- `npm run db:verify:access`: pass
- `git diff --check`: pass

## Evidence

- Reviewed the complete `origin/main..1926d0378a490ac318d8a54edd465ab5ac2058b7` delta across quality, security, performance, and tests.
- Confirmed HEAD matches the target, origin/main merge base matches the base commit, and the current spec SHA-256 matches the pending request.
- Confirmed only `blueprint/context/review.md` and `blueprint/context/findings.md` differ from HEAD as permitted independent-review evidence paths.
- Backend verification passed all 47 tests; local access verification reported RLS enabled and zero browser-role table grants.

## Findings

- F-15 [P2] open
- F-16 [P2] open

## Remaining risk

- F-15 remains open for avoidable sensitive-column overfetching.
- F-16 remains open for credential-query failures that may revoke an otherwise valid session.
- No P0 or P1 findings remain open or fixed.
