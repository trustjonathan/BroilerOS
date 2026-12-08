# BroilerOS Final Implementation Map

**Status:** Execution guide — approved sequence, not a claim that implementation is complete  
**Repository:** `trustjonathan/BroilerOS`  
**Last reviewed:** 2026-12-08  
**Purpose:** Provide one controlled, evidence-based path from the current frontend preview to a tested first release. This document links the existing technical documents and tells us when each one governs the work.

---

## 1. How to use this map

This is the navigation and sequencing document. It does not replace the detailed specifications linked below.

For every phase:

1. Read the linked sections before changing code.
2. Inspect the actual repository files and current tests. Documentation is a guide, not proof that the repository still matches it.
3. State the exact change being made and the files expected to change.
4. Implement one bounded task at a time.
5. Run the relevant tests and inspect the result.
6. Update `docs/IMPLEMENTATION_LOG.md` with what was actually implemented, tested, and left unresolved.
7. Do not proceed through a failed gate. Fix or explicitly document the blocker first.

**A phase is complete only when its exit evidence exists.** A file being created, a server starting once, or a screen looking correct is not enough by itself.

### Core documents

| Document | Use it for |
|---|---|
| [Backend Roadmap](./BACKEND_ROADMAP.md) | Overall scope, product constraints, implementation priorities, exclusions and current-state gaps |
| [Backend Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md) | Backend directory layout, Fastify request lifecycle, authentication/session design, route/service/repository responsibilities |
| [Security Architecture](./SECURITY_ARCHITECTURE.md) | Trust boundaries, secrets, cookies, CSRF, CORS, authorization, RLS and security tests |
| [Database Workflow](./DATABASE_WORKFLOW.md) | PostgreSQL modelling, migrations, constraints, RLS, database testing and data ownership |
| [Current Architecture](./ARCHITECTURE.md) | Existing frontend routes, providers, contracts and the planned frontend-to-backend boundary |
| [Implementation Log](./IMPLEMENTATION_LOG.md) | Verified progress, test evidence, decisions, blockers and remaining work |
| [Frontend-to-Backend API Contract](./FRONTEND_API_CONTRACT.md) | Maps existing farmer/admin provider methods to proposed API operations, security controls, data-integrity rules and unresolved contract decisions |
| [Farmer Onboarding and Guided Product Tour](./ONBOARDING_AND_PRODUCT_TOUR.md) | Specifies account entry, first-farm setup, multi-farm context, optional first-batch guidance, and the complete farmer-facing tour script and behavior |

### Fixed project constraints

- Keep the completed React/Vite screens and English/Luganda experience. Backend implementation is not permission to redesign them.
- Frontend remains at the repository root; backend is a separate `backend/` application; Supabase CLI configuration and migrations live in root `supabase/`.
- Use TypeScript, Node.js, Fastify, Supabase Auth email/password, Supabase PostgreSQL, Supabase CLI migrations and Render hosting as already selected.
- Begin with a modular monolith, not microservices.
- The PWA calls the Fastify API. It must not access private application tables directly through Supabase.
- Use server-managed persistent sessions. Adopted farmer policy: 90-day rolling inactivity expiry and 180-day absolute maximum age. Current-device logout and post-success password-reset revocation are required; selected-device revocation and logout-all remain undecided.
- Farmer self-registration is allowed; administrator accounts are invitation-only. Email verification is mandatory before private farm functionality. The adopted verification-link target is 24 hours, but effective local/hosted Supabase expiry remains unverified. Successful verification should establish the persistent session, subject to verification against the selected implementation.
- No SMS. Do not add SMS providers, SMS costs, or SMS delivery paths.
- Do not invent poultry thresholds, vaccination schedules, financial/accounting formulas, geographic datasets, or marketplace rules. Capture unresolved domain rules and obtain approval before making them authoritative.
- Do not claim that preview actions are live, persistent, delivered, published, or paid unless the relevant server-side operation has succeeded.

---

## 2. Ordered implementation sequence

## Phase 0 — Confirm the working repository and establish a safe baseline

**Goal:** Make sure implementation starts from the intended repository state and that the existing frontend still passes its baseline checks.

**Read first:**
- [Current Architecture](./ARCHITECTURE.md)
- [Backend Roadmap — verified current state](./BACKEND_ROADMAP.md)
- [Implementation Log](./IMPLEMENTATION_LOG.md)

**Actions:**
1. Confirm the local clone is `trustjonathan/BroilerOS` and identify the current branch.
2. Check `git status`; do not overwrite uncommitted user work.
3. Confirm Node.js matches the repository's current Volta pin (`22.23.5`) and inspect npm version.
4. Install dependencies using the existing lockfile.
5. Run the existing frontend typecheck and production build.
6. Record any pre-existing failures before making backend changes.

**Exit evidence:**
- Clean or understood Git working tree.
- Recorded branch and runtime versions.
- Existing frontend typecheck and build results captured.
- No unexplained baseline regression.

**Do not:** restructure the frontend, replace its package manager, or start backend feature work before this baseline is known.

---

## Phase 1 — Reconcile the real frontend contracts with the implementation plan

**Goal:** Know exactly what the backend must serve before designing endpoints or database tables.

**Read first:**
- [Backend Roadmap — integration seams and first-release scope](./BACKEND_ROADMAP.md)
- [Current Architecture — farmer and admin data sources](./ARCHITECTURE.md)
- [Database Workflow — verified frontend data requirements](./DATABASE_WORKFLOW.md)

**Inspect these existing files in the repository:**
- `src/data/workspace.ts`
- `src/data/WorkspaceDataProvider.tsx`
- `src/data/admin.ts`
- `src/data/AdminDataProvider.tsx`
- `src/App.tsx`
- The pages and tests that consume those contracts.

**Actions:**
1. Inventory every data-source method, input, output, and error state in both provider contracts.
2. Trace each method to the screen/action that uses it.
3. Classify each field as user input, server-owned value, derived display value, or preview-only value.
4. Identify which existing actions need durable persistence in the first release.
5. List missing or ambiguous business rules. Do not resolve them by guessing.
6. Produce an API-to-frontend contract checklist before implementing routes.

**Exit evidence:**
- A checked list of existing provider methods and their callers.
- A list of required API operations and response shapes.
- A list of unresolved product/domain decisions with an owner or validation step.
- The [Frontend-to-Backend API Contract](./FRONTEND_API_CONTRACT.md) is reviewed and reconciled with the database model and security policies.
- No UI redesign required to describe the data flow.

**Do not:** write endpoints based only on screenshots, assume displayed calculations are approved formulas, or treat demo fixtures as real production data.

---

## Phase 2 — Build the minimal backend foundation

**Goal:** Establish a reliable Fastify service before adding authentication or business modules.

**Read first:**
- [Backend Structure — folder structure and file responsibilities](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)
- [Backend Roadmap — selected stack](./BACKEND_ROADMAP.md)
- [Security Architecture — environment and logging requirements](./SECURITY_ARCHITECTURE.md)

**Actions:**
1. Create the isolated `backend/` package and TypeScript configuration.
2. Use the repository's selected Node.js runtime as the initial compatibility target.
3. Add Fastify and only the dependencies needed for the foundation.
4. Implement validated environment configuration; fail startup when required configuration is missing or invalid.
5. Separate Fastify application construction from the process entry point.
6. Add structured logging, request IDs, a consistent error handler and graceful shutdown.
7. Add a minimal health/readiness route that does not reveal secrets or internal configuration.
8. Add unit/integration tests for startup validation, health response and safe error handling.
9. Add a backend `.env.example` containing names and safe placeholders only.

**Exit evidence:**
- Backend starts locally with valid configuration.
- Invalid required configuration causes a clear startup failure.
- Health route returns the documented response.
- Error responses do not leak stack traces, tokens or secrets.
- Backend tests pass.
- Frontend typecheck/build still pass.

**Do not:** add authentication, business endpoints, a privileged database client, or production secrets before the foundation is tested.

---

## Phase 3 — Establish Supabase project tooling and migration discipline

**Status:** COMPLETE WITH A DOCUMENTED NON-BLOCKING VECTOR LIMITATION. The stack was restored after the documented `db:stop` container/network removal.

**Goal:** Make database changes repeatable, reviewable and safe before creating application tables.

**Read first:**
- [Database Workflow](./DATABASE_WORKFLOW.md)
- [Phase 3 — Supabase CLI and Migration Workflow](./PHASE_3_SUPABASE_CLI_AND_MIGRATIONS.md)
- [Security Architecture — database trust boundaries and RLS](./SECURITY_ARCHITECTURE.md)
- [Backend Roadmap — selected data-access and migration decisions](./BACKEND_ROADMAP.md)

**Actions:**
1. Pin the Supabase CLI version and expose root npm scripts so contributors use the same executable.
2. Keep the root supabase/config.jsonc in version control; it contains a local project identifier only.
3. Validate the configuration locally and in GitHub Actions.
4. Start the local Supabase stack with Docker and verify status, migration listing, clean reset and database lint.
5. Store all schema changes as reviewed SQL migrations in supabase/migrations/.
6. Keep seed data absent until synthetic development fixtures are explicitly designed.
7. Document database TypeScript type generation; decide its output path and CI drift check when the first schema exists.
8. Keep local, development/staging and production projects distinct. Do not link a hosted project until its purpose and owner are confirmed.
9. Apply remote migrations only after local clean-reset verification, review of the exact target and a dry run.

**Exit evidence:**
- Supabase CLI version and commands documented and pinned.
- Supabase config validation passes locally; GitHub Actions validation is configured for relevant changes.
- A clean local database can be started and migrated from an empty state.
- Migration history is version-controlled; each migration has been reset-tested.
- Seed data is absent or explicitly synthetic and development-only.
- Local, staging and production targets are clearly separated.
- No production schema has been changed manually outside the migration process.

**Current verification:** Supabase CLI 3.5.0 and configuration validation pass. The approved reset completed on local port 55322, local lint reported no schema errors, and no application migration, seed data or application relation exists. Vector cannot reach Docker's log API over IPv6, so local container-log ingestion is unavailable. `db:stop` returned 0 but removed BroilerOS containers and its network; three volumes remained. The user authorized `db:start` to recreate the stack with those volumes, and subsequent status/lint checks passed.

**Phase 3 outcome:** The explicitly approved local reset, database lint, startup and status checks passed. The local database is available for Phase 4. Vector log ingestion remains unavailable but is non-blocking for database work. The `db:stop` removal of containers/network, retained volumes and authorized stack recreation are recorded in the Phase 3 workflow document. No application code changed, so frontend/backend regression checks were not required.

**Do not:** create a large schema in one unreviewed migration, place credentials in Git, or apply untested migrations to production.

---

## Phase 4 — Design and test the identity, account and session foundation

**Goal:** Implement secure identity and persistent sessions before exposing private farm data.

**Status:** PLANNING COMPLETE — IMPLEMENTATION NOT STARTED. See the [Phase 4 authentication and sessions plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md) for verified provider behavior, repository findings, architecture gates, and acceptance tests.

**Read first:**
- [Backend Structure — authentication-to-database flow and session lifecycle](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)
- [Security Architecture — cookies, CSRF, CORS, session and secret handling](./SECURITY_ARCHITECTURE.md)
- [Backend Roadmap — approved registration and session policies](./BACKEND_ROADMAP.md)
- [Database Workflow — identity and roles](./DATABASE_WORKFLOW.md)

**Actions:**
1. Follow the [14-stage implementation sequence](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md#9-implementation-sequence-and-exit-criteria); resolve or explicitly retain each approval gate before implementing dependent behavior.
2. Keep the opaque cookie plus private durable session registry as the selected direction. The browser receives no provider tokens; all refreshes use the fenced coordinator.
3. Before production, select and test the actual PostgreSQL runtime role/connection, encrypted token outbox, refresh/revocation recovery, restore procedure, JWT signing, and hosting origins.
4. Inspect and test the effective local and hosted email-token expiry separately for confirmation, recovery, email changes and invitations. Preserve 24 hours as the adopted target until the owner changes it.
5. Implement current-device logout and revoke BroilerOS sessions only after confirmed password-reset success. Preserve sessions after a definitive failed password update. Do not implement pre-update revocation without explicit owner approval.
6. Expose selected-device revocation/logout-all only if approved. Enable administrator invitation and TOTP only after permissions and lost-device recovery are approved.

**Exit evidence:**
- Tests demonstrate registration, verification, login, logout and recovery with the approved error/recovery behavior.
- Unverified accounts cannot access private farm endpoints even if they bypass the UI.
- Cookies are HttpOnly, Secure in production and use the approved SameSite policy.
- Browser JavaScript cannot read Supabase access/refresh tokens.
- CSRF and exact-origin CORS tests pass.
- Rolling and absolute expiry, serialized refresh, provider-revocation outbox, refresh/revocation races and restore behavior are tested.
- Successful password reset revokes every BroilerOS session and requires fresh sign-in; definitive failure preserves sessions; provider revocation is tracked separately.
- Admin role cannot be self-selected or assigned through public registration.
- Admin routes enforce verified AAL2; invitation, TOTP enrollment/challenge, and approved factor-recovery flows are tested.

**Stop condition:** If any required approval, privilege/security test, opaque-cookie/session-registry test, refresh/revocation recovery test, or Supabase verification flow fails, pause before building protected modules.

---

## Phase 5 — Create the minimum database identity, farm ownership and RLS model

**Goal:** Establish who owns a farm, who can access it, and how PostgreSQL independently enforces that boundary.

**Read first:**
- [Database Workflow — identity, relationships, constraints and RLS](./DATABASE_WORKFLOW.md)
- [Security Architecture — RLS and privileged operations](./SECURITY_ARCHITECTURE.md)
- [Backend Structure — request-scoped Supabase clients](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)

**Actions:**
1. Finalise the minimum identity/profile and farm membership model.
2. Implement the approved one-user-to-many-farms ownership model; keep each farm owner-only initially. Shared farm membership remains deferred.
3. Define trusted application roles and permissions separately from editable user metadata.
4. Create reviewed migrations for identity/profile references, farms, houses and required membership relationships.
5. Add foreign keys, uniqueness rules, check constraints and indexes based on actual access patterns.
6. Enable RLS on every exposed private table.
7. Write policies using the verified authenticated identity and the approved membership model.
8. Add database tests for allowed access, denied access, cross-farm access and unauthorised writes.
9. Generate/update database TypeScript types after migrations.

**Exit evidence:**
- A clean database can apply the migrations.
- A farmer can access only farms they are authorised to access.
- Cross-farm reads and writes fail under actual `authenticated` role behavior.
- Tests cover anonymous, authenticated, non-member and privileged cases.
- Backend normal requests use a request-scoped user JWT client.
- Service-role credentials are isolated and not used as the default data-access path.

**Do not:** build batch/record APIs on top of an unproven farm ownership model or assume RLS is working because a query succeeds as a database owner.

---

## Phase 6 — Implement farm setup and broiler batch lifecycle

**Goal:** Replace farm, house and batch preview actions with validated, persistent operations.

**Read first:**
- [Backend Roadmap — farm/batch scope and sequence](./BACKEND_ROADMAP.md)
- [Database Workflow — farm, house and batch model](./DATABASE_WORKFLOW.md)
- [Farm and House Setup Specification — approved fields and lifecycle](./FARM_SETUP_SPECIFICATION.md)
- [Backend Structure — module/service/repository responsibilities](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)

**Actions:**
1. Translate the approved farm/house specification into reviewed request/response schemas.
2. Implement farm list/create/select, archive/restore and house list/create/update/archive/restore operations.
3. Keep farm creation and house creation separate; support zero-house farms and safe retries.
4. Enforce owner-only farm access in service logic and RLS; validate the device-local active-farm selector on every request.
5. Prevent invalid cross-farm house/batch relationships and enforce one active batch per house with a concurrency-safe PostgreSQL constraint.
6. Define server-owned identifiers, timestamps and audit fields.
7. Add tests for valid workflows, invalid input, archive restrictions, concurrent batch creation, duplicate/conflicting operations and access boundaries.

**Exit evidence:**
- Farm, house and batch data survives reload and a new authenticated session.
- Farmers can archive/restore farms and houses only under the approved lifecycle rules; history remains intact.
- Concurrent attempts cannot create two active batches in one house.
- Users cannot attach a batch to another farm's house.
- API validation and database constraints reject invalid relationships.
- Existing farm screens can be populated from authoritative API data without redesign.

## Phase 7 — Implement flock records and authoritative production calculations

**Goal:** Persist daily farm activity and derive production figures from agreed, traceable rules.

**Read first:**
- [Backend Roadmap — records, calculations and unresolved business rules](./BACKEND_ROADMAP.md)
- [Database Workflow — flock records and history](./DATABASE_WORKFLOW.md)
- [Security Architecture](./SECURITY_ARCHITECTURE.md)

**Actions:**
1. Map each existing record type to an approved, language-neutral domain code.
2. Define validation for date, quantity, unit, batch and sample count.
3. Persist author, farm, batch, creation time and correction history.
4. Decide how edits, reversals and corrections preserve historical accuracy.
5. List every displayed production metric and identify its source facts and formula.
6. Obtain domain approval for each formula/threshold before implementing it.
7. Implement calculations in tested domain services or database functions where transactionality requires them.
8. Add tests for normal, boundary, missing-data and correction cases.

**Exit evidence:**
- Records are durable, correctly scoped and auditable.
- Derived metrics are reproducible from stored source records.
- Formula tests use approved examples and boundary cases.
- No invented target, mortality threshold, vaccination schedule or production rule is embedded in code.

**Do not:** use current demo totals as ground truth or silently change how a farmer's historic figures are interpreted.

---

## Phase 8 — Implement expenses, sales and financial reporting

**Goal:** Persist financial entries accurately without claiming to process payments.

**Read first:**
- [Backend Roadmap — finance scope and exclusions](./BACKEND_ROADMAP.md)
- [Database Workflow — expense, sale and money data](./DATABASE_WORKFLOW.md)
- [Security Architecture](./SECURITY_ARCHITECTURE.md)

**Actions:**
1. Confirm the meaning of each expense and sale field in the existing UI.
2. Define currency and unit handling explicitly (UGX in the current product UI).
3. Agree revenue, quantity, weight-basis and payment-status semantics before implementing authoritative totals.
4. Persist entries with farm scope, author, timestamps and correction history.
5. Implement validated totals and report queries from persisted data.
6. Keep payment status as a recorded business value unless a real payment integration is separately approved.
7. Test arithmetic, rounding, invalid values, edits/corrections and farm isolation.

**Exit evidence:**
- Financial entries persist and remain correctly scoped.
- Totals reconcile to the approved rules and test fixtures.
- No payment is represented as processed or confirmed by this module.
- Financial corrections leave an appropriate audit history.

---

## Phase 9 — Implement dashboard and report read models

**Goal:** Replace illustrative dashboard and admin-independent summary figures with efficient, accurate server read models.

**Read first:**
- [Backend Roadmap — reporting and dashboard scope](./BACKEND_ROADMAP.md)
- [Database Workflow — indexes and query patterns](./DATABASE_WORKFLOW.md)
- [Current Architecture — dashboard consumers](./ARCHITECTURE.md)

**Actions:**
1. Inventory each dashboard/report value and identify its authoritative source.
2. Define date ranges, timezone interpretation, missing-data behavior and aggregation rules.
3. Build query/service read models that avoid N+1 request patterns.
4. Add appropriate indexes only after examining query patterns.
5. Test summaries against known source records and large-enough fixtures.
6. Ensure every summary is scoped to the authenticated user's permitted farms.

**Exit evidence:**
- Displayed figures can be traced to stored records and documented formulas.
- Date-range and empty-state behavior is tested.
- Query performance is measured rather than assumed.
- Cross-farm information cannot leak through aggregates.

---

## Phase 10 — Implement knowledge content and saved guides

**Goal:** Serve reviewed content and persist user saves without presenting unreviewed material as authoritative advice.

**Read first:**
- [Backend Roadmap — knowledge scope](./BACKEND_ROADMAP.md)
- [Database Workflow — knowledge and saved-guide model](./DATABASE_WORKFLOW.md)

**Actions:**
1. Define content status, authorship, source/citation and review metadata.
2. Define who may draft, review and publish content.
3. Persist approved guides and user saved-guide relationships.
4. Keep veterinary/technical review gates where the product requires them.
5. Test publication permissions and user save/remove behavior.

**Exit evidence:**
- Only approved/published content appears in farmer-facing results.
- Review and publication actions are authorised and auditable.
- Saved guides persist per user.
- No unsourced sample content is represented as professional or veterinary advice.

---

## Phase 11 — Implement marketplace listings and enquiry records

**Goal:** Persist farmer listings and enquiry records while keeping external communication and payments out of scope.

**Read first:**
- [Backend Roadmap — marketplace scope and exclusions](./BACKEND_ROADMAP.md)
- [Database Workflow — listings and enquiries](./DATABASE_WORKFLOW.md)
- [Security Architecture](./SECURITY_ARCHITECTURE.md)

**Actions:**
1. Confirm listing fields, price basis, quantity units, availability date and publication states.
2. Enforce that only an authorised farm member can create or manage that farm's listing.
3. Implement listing browse/search and owner-scoped management.
4. Persist enquiry sender, listing, recipient, content and timestamps.
5. Define abuse controls and privacy rules for contact information.
6. Make UI status clear: an enquiry record being saved is not proof that an external message was delivered.
7. Test listing visibility, owner permissions, enquiry access and invalid state transitions.

**Exit evidence:**
- Listings persist and obey publication/ownership rules.
- Users see only enquiries they are permitted to view.
- The API does not claim to deliver messages externally.
- No payment gateway, buyer messaging delivery or SMS integration has been added.

---

## Phase 12 — Implement administrator permissions, audit and operational actions

**Goal:** Replace the admin preview with tightly controlled, traceable operations.

**Read first:**
- [Backend Roadmap — admin scope](./BACKEND_ROADMAP.md)
- [Security Architecture — administrator access and privileged operations](./SECURITY_ARCHITECTURE.md)
- [Database Workflow — roles, audit and data requests](./DATABASE_WORKFLOW.md)
- [Backend Structure — admin route groups and authorization](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)

**Actions:**
1. Approve the administrator permission matrix. This is still an open decision.
2. Implement invitation-only provisioning and trusted role assignment.
3. Enforce deny-by-default permission checks in backend services/routes.
4. Persist immutable or append-only audit events for sensitive actions.
5. Implement moderation, guide review and data-request workflows only where their requirements are defined.
6. Apply reason capture and least-privilege controls to support access.
7. Test that ordinary farmers cannot invoke admin endpoints, even by direct HTTP requests.
8. Test each admin role against both allowed and denied operations.

**Exit evidence:**
- Every admin route has an explicit permission requirement.
- Admin identity/permissions come from a trusted server-controlled source.
- Sensitive actions create audit evidence.
- Role matrix tests prove both positive and negative cases.
- No frontend role label or request-body field can grant privilege.

**Stop condition:** Do not expose admin routes until the permission matrix and provisioning process are approved and tested.

---

## Phase 13 — Connect the existing frontend providers to the API

**Goal:** Replace demo data sources without redesigning screens or moving network/database logic into page components.

**Read first:**
- [Current Architecture — provider injection points](./ARCHITECTURE.md)
- [Backend Roadmap — integration seams](./BACKEND_ROADMAP.md)
- [Backend Structure — API routes and response conventions](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)

**Actions:**
1. Implement a typed frontend API client with cookie credentials, CSRF handling and consistent error mapping.
2. Implement the production `UserWorkspaceDataSource` adapter against the verified backend API.
3. Implement the production `AdminDataSource` adapter only after admin backend authorization is complete.
4. Keep DTO-to-domain mapping in the adapters, not page components.
5. Preserve loading, empty, action-error, refresh-error and retry states.
6. Remove success-shaped demo fallbacks from production mode; keep demo mode explicit if retained.
7. Verify that a successful mutation is confirmed by the server and reflected from authoritative data.
8. Test English and Luganda behavior; API codes remain language-neutral and user-facing messages are translated at the frontend boundary.

**Exit evidence:**
- Existing screens use real API data through their existing provider contracts.
- Page components do not contain raw database access or scattered fetch logic.
- Failed writes are shown as failures and do not create false success states.
- Refresh/reload and a second device/session show persisted server data.
- Admin routes remain inaccessible without valid admin permissions.

---

## Phase 14 — Deployment, CI and environment separation

**Goal:** Deploy the tested backend safely and reproducibly.

**Read first:**
- [Backend Roadmap — Render and GitHub deployment decisions](./BACKEND_ROADMAP.md)
- [Backend Structure — runtime environment and deployment layout](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)
- [Security Architecture — secrets and production configuration](./SECURITY_ARCHITECTURE.md)
- [Database Workflow — migration release process](./DATABASE_WORKFLOW.md)

**Actions:**
1. Configure the Render service with `backend/` as its root directory and documented build/start commands.
2. Connect deployment to the approved GitHub repository and branch.
3. Add CI for frontend typecheck/build, backend typecheck/tests and migration checks.
4. Configure production environment variables in Render/Supabase dashboards, never in Git.
5. Configure exact production frontend/backend origins, HTTPS, secure cookies and CORS/CSRF settings.
6. Establish a reviewed migration promotion process; do not automatically run destructive schema changes at application startup.
7. Add health checks, structured logs and safe operational diagnostics.
8. Test deployment rollback and recovery procedures.

**Exit evidence:**
- A known commit deploys reproducibly.
- CI blocks deployment on failing required checks.
- No secrets are present in repository history or frontend bundles.
- Production health checks pass.
- Database migrations are applied through the documented release process.
- Rollback/recovery steps have been rehearsed.

---

## Phase 15 — Security, reliability and farmer pilot acceptance

**Goal:** Prove the first release works for real farmer workflows and fails safely.

**Read first:**
- [Security Architecture — security test plan](./SECURITY_ARCHITECTURE.md)
- [Backend Roadmap — release scope and acceptance](./BACKEND_ROADMAP.md)
- [Implementation Log](./IMPLEMENTATION_LOG.md)

**Actions:**
1. Run end-to-end tests for registration, verification, login, persistent session, logout and recovery.
2. Run cross-farm isolation, unverified-user, admin-denial and CSRF tests.
3. Test invalid inputs, duplicate submissions, network interruption, database failure and expired sessions.
4. Test data correctness for batch records and finance using farmer-reviewed examples.
5. Check logs for accidental personal data, passwords, cookies or tokens.
6. Measure response time and database query behavior under realistic pilot usage.
7. Verify backup/restore and migration recovery expectations.
8. Conduct a controlled farmer pilot; record usability and domain-rule feedback without silently changing approved calculations.
9. Fix high-severity correctness/security issues before widening access.

**Exit evidence:**
- Critical security and data-integrity tests pass.
- Farmer workflows are validated with real users and reviewed examples.
- Known limitations are documented.
- There is a rollback and support procedure.
- Release scope is explicit; deferred features are not advertised as live.

---

## 3. Work that must remain gated or deferred

These items must not slip into implementation simply because a screen or placeholder exists.

| Item | Current position | Gate before implementation |
|---|---|---|
| SMS | Explicitly excluded for now | New explicit product decision |
| Notification delivery channel/provider | Not selected; server must enforce eligibility and recipients | Decide channel, consent, costs, retry and delivery semantics |
| Offline write queue and conflict resolution | Not implemented | Define offline data model, conflict policy and security implications |
| Payments/mobile money | Out of first backend slice | Separate payment requirements, provider and reconciliation design |
| Live external buyer messaging | Not in first backend slice | Define delivery provider, privacy, abuse and failure behavior |
| Subscription billing | Not approved | Product and commercial decision |
| Poultry targets, mortality thresholds, vaccination schedules | Must not be invented | Validate with qualified poultry domain sources and farmers |
| Financial/accounting formulas | Must not be inferred from preview totals | Approve explicit formulas, units, rounding and correction rules |
| Admin permission matrix | Still open | Approve role-by-role permissions before admin release |
| Farm ownership/membership model | Still open | Approve data model before farm-scoped APIs |
| PostgreSQL session-store role/connection and retention | Proposed, owner approval and privilege proof pending | Approve the role/connection, retention/coalescing and restore policy; pass local and hosted privilege matrix and independent security review |
| Cookie/security plugin versions | Exact compatible versions not selected | Pin and test Fastify-compatible versions; cookie contains only the opaque identifier |
| Production JWT signing | ES256/JWKS recommended; hosted project not configured or verified | Configure actual hosted project and test key discovery, rotation, required claims and revocation behavior |
| Password-reset failure recovery | Post-success revocation adopted; ambiguous/local-failure recovery open; pre-update revocation unapproved | Approve and test fail-closed reconciliation before enabling reset; do not revoke before update without explicit approval |

---

## 4. Required development discipline

### 4.1 One task at a time

A phase may contain several tasks, but implementation should be broken into small reviewable changes. For each task, record:

- **Objective:** the behavior being added.
- **Files:** the exact expected files to create or change.
- **Reason:** why the change is required by an existing contract or approved decision.
- **Risk:** security, data-integrity or compatibility implications.
- **Tests:** the command(s) and expected behavior.
- **Result:** actual test output and any remaining issue.

### 4.2 Git and change control

- Work on a feature branch for each coherent milestone.
- Keep commits small and descriptive.
- Review the diff before committing.
- Never commit `.env`, service-role keys, database passwords, access tokens, refresh tokens or real farmer data.
- Do not combine a UI redesign, backend feature and unrelated refactor in one change.
- Do not overwrite local changes that have not been reviewed.
- Keep migration files immutable after they have been applied to a shared environment; create a new corrective migration instead.

### 4.3 Testing rule

Use the narrowest relevant test first, then the full affected test suite. At minimum, preserve:
- Frontend typecheck and production build.
- Backend typecheck and unit/integration tests.
- Migration-from-empty-database test.
- RLS tests under realistic database roles.
- Authentication/session and CSRF tests.
- API-to-provider integration tests.
- End-to-end farmer workflow tests before release.

A test that has not actually been run must be marked **not run**, not passed.

### 4.4 Documentation rule

Update:
- The relevant technical document when an approved design changes.
- [Implementation Log](./IMPLEMENTATION_LOG.md) whenever implementation or verification status changes.
- This implementation map only when phase order, gates or scope materially change.

Keep the status labels precise:
- **Planned** — agreed direction, no code yet.
- **In progress** — implementation has started.
- **Implemented** — code exists.
- **Verified** — relevant tests/checks have passed.
- **Blocked** — a named dependency or decision prevents progress.
- **Deferred** — intentionally outside the current release.

---

## 5. Immediate next step

The farmer onboarding and guided-tour specification is documented in [Farmer Onboarding and Guided Product Tour](./ONBOARDING_AND_PRODUCT_TOUR.md), and first-release farm, house and batch lifecycle rules are settled in [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md). The next work is backend foundation and database implementation in the approved phase order, including administrative-unit data import, owner-only RLS, farm/house lifecycle operations and the concurrency-safe one-active-batch constraint. Onboarding UI remains gated on working auth/session, farm creation and farm-scoped provider behavior.

Start at **Phase 0**, not at authentication or database feature coding. Once the local repository baseline is confirmed, continue the existing phase gates. Do not jump directly into onboarding UI code: authentication, farm ownership, farm creation and farm-scoped context must be reliable first.

**Current verified position when this map was written:** the frontend preview and its typed data-provider boundaries exist; the backend package, Fastify service and Supabase CLI project have not yet been established. The architecture and policies in the linked documents are plans/approved decisions, not implemented functionality.
