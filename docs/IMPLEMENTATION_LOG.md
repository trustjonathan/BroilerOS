# BroilerOS implementation log

This document is updated as implementation decisions and code change.

## Product constraints

- Uganda-first broiler farm software.
- Mobile-first installable web application (PWA).
- English and Luganda are first-class languages, switchable by the user.
- Start with useful broiler production records and calculations; expand only after validating the first workflow with farmers.
- Do not represent placeholder pages as completed farm functionality.

## Milestone 0 — Application foundation

**Status:** Implemented and verified. The frontend workspace preview is recorded in Milestone 1.

### Delivered

- React + TypeScript + Vite application entry point.
- React Router routes for home and dashboard placeholder.
- i18next translation setup with English and Luganda resource files.
- Language selector; selected language persists in browser local storage.
- Responsive mobile-first styling.
- PWA manifest metadata and auto-update registration through `vite-plugin-pwa`.
- TypeScript strict mode and scripts for type checking/building.
- README with setup instructions and current scope.

### Important files

| File | Responsibility |
| --- | --- |
| `index.html` | Browser document shell and app mount element |
| `src/main.tsx` | React entry point; installs i18n provider and router |
| `src/App.tsx` | Responsive workspace shell, navigation, language switcher and routes |
| `src/components/` | Searchable combobox, icons and local preview forms |
| `src/pages/WorkspacePages.tsx` | Dashboard, farm, records, money, knowledge and marketplace screens |
| `src/pages/ProfilePages.tsx` | Profile, settings, data, privacy and saved-guide screens |
| `src/data/workspace.ts` | Farmer domain models, typed data-source contract and in-memory demo adapter |
| `src/data/WorkspaceDataProvider.tsx` | Injectable farmer source provider and load/refresh state |
| `src/data/admin.ts` | Admin domain models, typed data-source contract and in-memory demo adapter |
| `src/data/AdminDataProvider.tsx` | Injectable admin source provider and loading/error state |
| `src/i18n/index.ts` | Translation initialization, supported language type, preference persistence |
| `src/i18n/locales/en.json` | English interface strings |
| `src/i18n/locales/lg.json` | Initial Luganda interface strings |
| `src/styles.css` | Global visual system and responsive layouts |
| `vite.config.ts` | Vite, React, and PWA configuration |
| `package.json` | Dependencies and development scripts |

### Verification

- `npm run typecheck` — passed.
- `npm run build` — passed.
- English/Luganda translation-key parity check — passed (295 keys in each locale).
- Production preview smoke check — all workspace routes and the generated PWA manifest returned HTTP 200.

### Known limitations

- No API, database, authentication, or authoritative farm calculations.
- Luganda translations are first drafts and require review by fluent speakers and broiler farmers before production.
- PWA manifest is configured; offline data entry and sync are not implemented.
- Font stylesheet currently references Google Fonts; self-host or provide a system-font fallback for deployments where external font access is unavailable.

## Milestone 1 — Responsive frontend workspace preview

**Status:** Implemented; frontend only.

### Delivered

- Responsive workspace shell with desktop sidebar and mobile bottom navigation.
- Dashboard, farm/house/batch, records, money, knowledge, marketplace and inbox preview screens.
- Profile overview, edit, settings, data/storage, privacy/safety, and saved-guide screens, including local theme and preference controls.
- Separate admin preview shell with overview, platform health, users/farms, marketplace moderation, knowledge review, and audit/access screens; admin routes are not protected or connected to roles or backend services.
- Local admin interactions for sample farm search/filtering, reason-gated support and moderation previews, knowledge review gates, and downloadable sample CSV exports.
- Searchable combobox with grouped options, keyboard navigation, empty state and accessible listbox semantics.
- Record, batch, expense, sale, listing and enquiry preview forms. No form submits to a server or persists after reload.
- Clearly labelled illustrative figures and six marketplace listings, with search and buyer filters; knowledge content remains unpublished until sources and review details are available.
- English and Luganda UI strings kept in sync.
- Admin routes now use an injectable `AdminDataSource`; the default demo adapter centralizes sample data and keeps preview mutations in memory.
- Admin chart series, report tabs and decisions, guide review counts and assignments, audit labels, data requests, and failure/loading states are backed by the same typed provider boundary.

### Known limitations

- Demo data is illustrative; it is not user or farm data. Admin preview mutations are not persisted.
- User actions update a shared in-memory workspace snapshot, so dashboard, farm, records, money, profile, and marketplace screens stay consistent within the current session. Reloading resets those changes.
- No preview action is persisted, actually synchronized, published, or sent to another user. Financial totals are calculated from illustrative session entries only.
- Admin figures and audit entries are illustrative. Admin decisions only affect local preview state; authentication, authorization, audit persistence, and data-request execution are not implemented.
- Authentication, backend, database, actual offline capture, authoritative calculations, reviewed knowledge articles and live buyer messaging remain unimplemented.

## Admin data boundary and screen parity

**Status:** Implemented as a frontend-only contract; no backend is connected.

### Delivered

- Typed `AdminDataSource` contracts and domain models in `src/data/admin.ts`.
- `AdminDataProvider` injection boundary with an explicit demo adapter as the default.
- Admin page loading, retry, and action-error states; chart series and route-specific list/action state are sourced through the provider.
- English and Luganda labels for the admin workflow, including status and audit-action mappings.
- Documentation for replacing the demo adapter with a future API implementation.

### Constraints

- The demo adapter is in-memory only. Its actions are previews and do not provide authorization, permanent audit history, or real backend effects.
- API DTO mapping, authentication, and authorization remain future work; the provider is not a security boundary.

## Milestone 2 — Farmer workspace data boundary

**Status:** Implemented as a frontend-only contract; no backend is connected.

### Delivered

- Typed `UserWorkspaceDataSource` contract and farmer domain models in `src/data/workspace.ts`.
- `WorkspaceDataProvider` injection boundary with a shared in-memory demo adapter.
- User screens now read a common snapshot and call source actions instead of using page-local fixture state.
- Record, batch, expense, sale, listing, enquiry, profile, preference, saved-guide, and local-record status flows update or reload from that source.
- Dashboard and money calculations, profile metrics, marketplace scope, and data exports derive from loaded snapshot data.
- Loading, retry, action-error, and refresh-error states are surfaced; preview-only integrations are labeled and unavailable actions do not claim remote effects.
- English and Luganda translation keys updated for session-preview behavior.

### Constraints

- The demo adapter is in-memory only. Reloading the page resets mutations; this is not browser persistence or offline storage.
- Sample rows are not presented as successfully synced. Record retry is disabled in demo mode.
- No API, authentication, authorization, authoritative farm calculations, payment processing, listing publication, or buyer messaging is implemented.
- Knowledge stays empty until verified guide data is supplied; saved guides therefore have no seeded content.

## Milestone 3 — Backend architecture and security planning

**Status:** Architecture decisions documented; backend implementation has not started.

### Decisions recorded

- Supabase managed PostgreSQL and Supabase Auth email/password.
- TypeScript + Node.js + Fastify backend, deployed to Render from GitHub.
- `@supabase/supabase-js` as the backend data-access client; Supabase CLI SQL migrations under `supabase/migrations/`.
- Fastify is the only application API used by the PWA. React screens continue to use the existing farmer/admin data-provider boundaries.
- Backend is planned as a modular monolith under a new `backend/` directory; existing frontend remains in root `src/`.
- Authentication uses a server-managed cookie-based BFF pattern. The browser does not receive Supabase access/refresh tokens. Cookie storage, refresh-token rotation and CSRF remain unimplemented; exact-origin CORS behavior was added and tested in the Secure API Foundation milestone below. Production origins still require explicit deployment configuration.
- Normal data requests use a request-scoped Supabase client carrying the verified user's access token. PostgreSQL grants and RLS enforce database-level access. Privileged service-role operations remain isolated and exceptional.
- Multi-row atomic workflows use reviewed PostgreSQL functions/RPC or another explicit transaction boundary.

### Documentation

- `docs/BACKEND_ROADMAP.md` — backend scope and implementation sequence.
- `docs/SECURITY_ARCHITECTURE.md` — trust boundaries, session and database security.
- `docs/DATABASE_WORKFLOW.md` — logical data requirements, RLS and migration workflow.
- `docs/BACKEND_STRUCTURE_AND_AUTH_FLOW.md` — proposed directory tree, file responsibilities, exact authentication-to-database request path, API organization and test matrix.
- `docs/ARCHITECTURE.md` — current frontend shape and selected future system boundary.

### Adopted session lifetime policy — 2026-12-08

- Farmers should normally sign in once and remain signed in across browser closes and device restarts.
- Persistent server-managed cookie; 90-day inactivity expiry with renewal on valid activity; 180-day absolute maximum age from original sign-in.
- Sessions are device-specific and revocable. Logout and approved password/account-security events revoke sessions.
- High-risk actions may require fresh authentication; routine farm work should not cause repeated login prompts.
- Detailed requirements recorded in `docs/BACKEND_STRUCTURE_AND_AUTH_FLOW.md` section 3.1.1 and summarized in the security architecture and backend roadmap.

**Status:** Product policy adopted and documented. No cookie/session implementation or tests have been completed.

### Still not implemented

No backend package, Fastify server, Supabase project/schema, authentication cookie, API route, database migration or production RLS policy has been created/applied. The documents are blueprints, not implementation evidence.

### Next milestone

Review and approve the remaining account lifecycle, farm ownership/membership and admin permission decisions. Then scaffold the backend foundation and local Supabase CLI workflow, test authentication/session handling and RLS, and implement one end-to-end farmer vertical slice behind the existing `UserWorkspaceDataSource` contract.

## Adopted account registration and email verification policy — 2026-12-08

**Status:** Approved and documented. No implementation or tests have been performed.

### Decisions recorded

- Farmers may self-register without an invitation.
- Administrator accounts are invitation-only; public registration cannot assign administrator privileges.
- Email verification is mandatory before private farm functionality.
- The adopted verification-link target is 24 hours; effective local and hosted expiry remains unverified.
- Successful verification automatically establishes the persistent server-managed BFF session.
- Unverified users may access public information but cannot create farms or access private farm records.
- Password recovery uses email only; SMS is excluded.
- Successful password reset revokes existing sessions.
- Changing an email address requires verification of the new address.
- Supabase Auth remains responsible for password storage and verification.

### Documentation updated

- `docs/BACKEND_STRUCTURE_AND_AUTH_FLOW.md` — detailed policy, access gates, callback/session expectations and acceptance criteria.
- `docs/SECURITY_ARCHITECTURE.md` — security requirements and required tests.
- `docs/BACKEND_ROADMAP.md` — adopted product decisions and implementation verification requirements.
- `docs/DATABASE_WORKFLOW.md` — account lifecycle requirements and database enforcement boundary.

### Still not implemented

No registration endpoint, invitation workflow, email template, Supabase Auth setting, verification callback, session cookie, password recovery endpoint, email-change flow, database policy or automated test has been created or configured as part of this documentation update. The adopted 24-hour target, effective provider expiry, and automatic session establishment must be verified against the actual Supabase configuration and opaque-cookie registry design before release.



## Milestone 4 — Frontend-to-backend API contract audit

**Status:** Draft contract documented; implementation has not started.

### Verified repository and baseline evidence

- Work is taking place on the dedicated `gpt-branch`; the working tree was clean at the time of the baseline checks.
- Node.js: `v22.23.5`; npm: `10.9.9`.
- `npm run typecheck` — passed with no reported errors.
- `npm run build` — passed. Vite emitted a non-blocking warning that the main minified JavaScript chunk is larger than 500 kB (reported output: 534.39 kB).
- Build generated the PWA service worker successfully.
- No application source code was changed during the baseline or contract audit.

### Source audit

Reviewed:
- `src/data/workspace.ts`
- `src/data/WorkspaceDataProvider.tsx`
- `src/data/admin.ts`
- `src/data/AdminDataProvider.tsx`
- `src/App.tsx`
- `src/main.tsx`
- `package.json`
- `README.md`
- `vite.config.ts`

Findings:
- Farmer and admin screens have separate injectable data-source contracts and demo adapters.
- Farmer workspace data is currently returned as a combined snapshot; public marketplace/knowledge data must not inherit private-farm access accidentally.
- There is no explicit farm-creation method in the current farmer data-source contract.
- Several farmer mutations omit a farm identifier; active-farm context and ownership/membership rules need an explicit decision.
- The demo selects the first active batch for some record/sale mutations; production must not copy that assumption without an approved rule.
- Admin role names exist in frontend types, but a server-side permission matrix is not defined.
- Admin support-access request and actual support access must remain separate capabilities.
- The current admin route is not protected by production authentication/authorization.
- The existing README correctly describes the app as frontend-only.

### Documentation created

- `docs/FRONTEND_API_CONTRACT.md` maps every existing farmer/admin data-source method to proposed API operations and records authentication, authorization, data-integrity requirements, integration strategy, security acceptance criteria and unresolved product decisions.

### Outstanding Phase 1 gates

- Reconcile the proposed API contract with the final database model and migration plan.
- Decide farm onboarding and active-farm behavior.
- Approve owner-only versus shared-farm membership rules.
- Define public marketplace browse and buyer/enquiry access semantics.
- Define batch selection and authoritative flock/financial mutation rules.
- Approve admin role permissions and the separate support-access workflow.
- Define offline retry/idempotency and synchronization semantics before implementing retry behavior.

### Next action

Complete the contract/database reconciliation and resolve or explicitly defer the decisions required for the first farmer vertical slice. Do not scaffold feature endpoints or migrations directly from proposed API paths before those gates are satisfied.


## Milestone 5 — Multi-farm ownership decision

**Status:** Product decision approved; design documentation updated; not implemented.

The product owner explicitly approved allowing each farmer account to operate multiple farms.

### Approved requirements

- One farmer account can own multiple farms.
- Each farm has one owner in the initial release.
- The owner selects one farm as the active workspace context.
- Workspace reads and farm-scoped mutations are scoped to the selected farm.
- The server verifies ownership on every request; client-supplied farm IDs are not authorization.
- Farm-specific production, houses, batches, expenses, sales and listings remain isolated.
- Shared access/collaboration by other user accounts is not approved and remains deferred.

### Documentation updates

- `docs/FRONTEND_API_CONTRACT.md`: records the decision, proposed farm list/create operations, active-farm context and required provider contract changes.
- `docs/DATABASE_WORKFLOW.md`: records one-to-many user-to-farms ownership, owner-only initial RLS/access policy, farm scoping and data-model implications.

### Remaining work before Phase 1 closes

- Define exact farm creation fields and onboarding transaction.
- Define farm archive/deletion and ownership-transfer behavior.
- Decide whether a user can create a farm with no houses initially.
- Extend the frontend provider contract with farm list/create/select operations and explicit farm-scoped command context.
- Reconcile the logical schema and RLS policy tests with the approved owner-only model.
- Resolve batch selection and record-to-batch associations; multi-farm support does not resolve those separate questions.

No application code or SQL migration has been created for this decision.


## Milestone 6 — Farmer onboarding and guided product tour specification

**Status:** Product/UX specification documented; no code or migration implemented.

### Scope documented

Created `docs/ONBOARDING_AND_PRODUCT_TOUR.md` to define:

- Welcome and English/Luganda language selection.
- Farmer self-registration, mandatory email verification, sign-in and recovery handoff using the already approved authentication/session policy.
- First-farm setup for the approved multi-farm, owner-only initial model.
- A resumable, optional farm setup checklist and optional first-batch guidance.
- A guided tour that navigates the farmer through every existing farmer-facing workspace route.
- A full 17-step English guide script covering the dashboard, farm/houses/batches, records, money, knowledge, marketplace, inbox, profile, settings, data, privacy and saved guides.
- Tour controls for start, pause, resume, skip, close and replay; route-aware anchors; responsive mobile behavior; accessibility; and progress persistence.
- Contextual mini-guides for complex actions.
- Proposed frontend component ownership, data/progress model, acceptance criteria and implementation gates.

### Source-level reconciliation

The script was mapped against the current farmer routes in `src/App.tsx`, `src/pages/WorkspacePages.tsx`, `src/pages/ProfilePages.tsx` and `src/components/PreviewDialog.tsx`. It deliberately distinguishes existing preview screens from features that are not yet implemented or whose domain rules remain unresolved.

### Important constraints retained

- No tour step forces a business-data mutation or creates sample farm activity.
- A farm with no houses or no active batch must have a valid, helpful path if the final domain rules permit it.
- The active farm selector is not an authorization boundary; server ownership checks remain mandatory.
- Tour content must not promise real notifications, offline sync, buyer-message delivery, payment processing, published listings, account deletion or other functionality that is not live.
- English copy is specified; Luganda wording requires fluent-speaker and farmer review.
- Admin screens are excluded from the farmer tour.
- No application source code, route, database schema or SQL migration was changed.

### Remaining decisions before onboarding implementation

Farm creation fields, zero-house behavior and the first-release house workflow are now settled in [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md).

Still separate:
- Farm archive/deletion and ownership transfer.
- Active-farm persistence across devices and exact selector behavior.
- House edit/merge/delete lifecycle and the one-active-batch-per-house rule.
- Production verification of dashboard metrics, tasks, reminders, marketplace, inbox, CSV export, privacy controls and account deletion before finalizing the tour copy.
- Fluent-speaker and broiler-farmer review of Luganda translations.

No onboarding/tour code or automated tests have been created. The document is a specification, not an implementation claim.


## Product decision — farms may start with zero houses

**Status:** Approved by the product owner.

- A farmer may create a farm with zero houses.
- House creation is an optional follow-up after farm creation; it is not a registration or farm-creation gate.
- The farmer can enter and use the farm workspace before adding a house.
- The onboarding checklist may recommend adding houses, but the farmer can defer that task.
- Do not create a placeholder/default house automatically.
- A batch must not be created without a valid house if the final batch-to-house domain relationship requires one. The interface should explain the prerequisite and direct the farmer to add a house.
- Empty states for farms with no houses and/or no active batches must be helpful and must not imply setup failure.

Updated `docs/ONBOARDING_AND_PRODUCT_TOUR.md` to replace the former open question with this approved decision. No application code or database migration was changed.


## Milestone 7 — Farm and house setup decisions settled

**Status:** Product decisions approved and documented; implementation not started.

### Approved farm fields

- Farm name: required, trimmed, 2–80 characters; names need not be unique per owner.
- District/city: required and selected from maintained Uganda administrative-unit data.
- Sub-county/division/town council, parish/ward and village/cell: optional cascading administrative selections.
- Region/sub-region: derived from the selected administrative unit, not entered separately.
- Farm description: optional, maximum 500 characters.
- Account phone is not duplicated as a farm contact field; public contact sharing remains separate and consent-controlled.
- Farm creation and first-house creation are separate transactions. A farm with zero houses is valid.

### Approved house workflow

- House name is required, trimmed, 1–40 characters, and unique within the farm after case normalization.
- Planned bird capacity is optional; if supplied it must be a positive whole number. It is informational initially, not an automatic stocking-density enforcement rule.
- Farmers add houses one at a time and may choose Add another house or Finish.
- No placeholder house is created. A farm with no houses has a helpful empty state; batch creation directs the farmer to add a house first.
- House occupancy is derived from the batch relationship, not manually selected during house creation.
- The existing demo's one-active-batch-per-house behavior remains to be confirmed before production enforcement.

### Data-source decision

Use UBOS administrative-unit codes and hierarchy as the authoritative baseline. Maintain a versioned local copy; validate imported updates against UBOS releases. Lower-level location fields remain optional so an incomplete dataset never blocks farm creation when district/city is known.

### Documentation updated

- Created `docs/FARM_SETUP_SPECIFICATION.md` with fields, validation, workflow, API/database implications and acceptance tests.
- Updated `docs/ONBOARDING_AND_PRODUCT_TOUR.md`, `docs/DATABASE_WORKFLOW.md`, `docs/FRONTEND_API_CONTRACT.md` and `docs/IMPLEMENTATION_MAP.md`.

No application code, route, database schema or SQL migration was changed. Archive/deletion, ownership transfer, shared access, active-farm persistence and house lifecycle remain separate decisions.


## Milestone 8 — Remaining farm and house lifecycle decisions settled

**Status:** Product decisions approved and documented; implementation not started.

### Farm lifecycle

- Archive/restore rather than hard-delete; retain operational and financial history.
- Archiving is blocked while active batches exist. Active listings are paused; enquiries/history remain available to the owner.
- Archived farms are hidden from normal selection and read-only. Restore does not automatically republish listings.
- Ownership transfer and shared membership are not supported in the first release.
- Permanent erasure, if legally required, is handled through a separate privacy/retention workflow.

### Active farm selection

- Remember selection per browser/device, not globally across devices.
- Store only a convenience farm ID locally; backend validates ownership and non-archived state on every request.
- With one farm, select automatically. With multiple farms and no valid saved selection, show the picker rather than silently choosing the first.
- Logout clears the local preference only.

### House lifecycle

- Owner can rename a house and change/clear its planned capacity.
- Archive rather than hard-delete or merge; block archive while an active batch exists.
- Archived houses cannot receive new batches or operational activity; history remains readable. Restore is owner-only.

### Batch occupancy

- Confirmed rule: maximum one active batch per house.
- New batch requires a non-archived house without an active batch.
- Completion is an explicit confirmed action; target-sale date does not auto-complete a batch.
- Enforce with a PostgreSQL partial unique index or equivalent concurrency-safe database constraint, not only an application check.
- Completed batches retain history and are not reopened through ordinary farmer actions.

### Onboarding and tour

- First-batch setup is optional and appears in the checklist/dashboard only when an eligible house exists.
- Tour steps are enabled only for features whose real behavior and server-side enforcement have been verified. Do not promise reminders, offline sync, exports, privacy controls, account deletion, marketplace messaging or veterinary content based only on preview UI.
- English is the source copy. Luganda needs fluent-speaker and broiler-farmer review before release.

### Documentation updated

Updated the farm/house specification, onboarding tour specification, database workflow, API contract and implementation map to record these decisions. No source code, routes, database schema or migrations were changed.


## Milestone 9 — Farm and house schema foundation (6b1)

**Status:** Local schema and tests implemented and verified on a clean reset.

### Delivered

- Versioned administrative-unit dataset metadata and a constrained
  district/city, subcounty/division, parish/ward and village/cell hierarchy.
- Owner-scoped farm and house tables with validated fields, timestamps,
  archive/restore state, foreign keys, indexes, explicit grants and RLS.
- House names are normalized by a generated lowercase column and unique within
  a farm; planned capacity is optional but must be positive when supplied.
- Synthetic pgTAP cases cover owner isolation, ownership derivation, grants,
  hierarchy, case-insensitive uniqueness, capacity, archive behavior and
  cross-account house writes.
- `npm run db:test` runs the database tests. No production UBOS data, routes,
  batch tables or hosted migration deployment are included.

### Verification

- `npm run db:reset` applied the full local migration history after explicit
  approval; `npm run db:test` passed all 33 pgTAP assertions and `npm run
  db:lint` reported no schema errors.
- Backend tests (48), backend typecheck/build, frontend typecheck/build, and
  `git diff --check` passed. Independent review remains required before
  `/complete`.

Remaining separate decisions: account-wide multi-farm dashboard; legal permanent-erasure process; future shared memberships/ownership transfer/house merging; and any stocking-density hard limits pending qualified poultry-domain validation.


## Milestone 9 — Initial Fastify backend foundation

**Status:** Source files committed to `gpt-branch`; automated execution verification is pending.

### Delivered in this slice

- Added an isolated `backend/` TypeScript package using Fastify 5, TypeBox and the Fastify TypeBox provider.
- Added strict Node.js ESM TypeScript configuration targeting Node.js 22.
- Added explicit runtime environment parsing for `NODE_ENV`, `HOST`, `PORT` and `LOG_LEVEL`; invalid values fail startup.
- Separated Fastify application construction (`src/app.ts`) from the process entry point (`src/server.ts`).
- Added a minimal `GET /health` route with a TypeBox response schema.
- Added a safe error envelope with request correlation; internal 5xx details are logged but not returned.
- Added graceful shutdown handling for SIGINT and SIGTERM.
- Added unit tests for environment validation and integration tests for health/404 behavior.
- Updated the root README to distinguish the existing frontend from the newly scaffolded backend.

### Code review

- Confirmed the backend is isolated from the root Vite package and does not import browser code.
- Confirmed no Supabase credentials, cookies, auth routes, database access or business assumptions were introduced prematurely.
- Confirmed the health route does not imply database/dependency readiness.
- Confirmed error responses do not expose arbitrary exception messages or stack traces.
- Confirmed tests use Fastify's in-process injection rather than opening a network port.

### Verification limitation

The current execution environment cannot resolve GitHub/npm network hosts, so the repository could not be cloned and backend dependencies could not be installed here. The source and tests are committed, but **typecheck, tests and build are not yet claimed as passed**. The backend lockfile must be generated from a successful install and committed before this phase is marked verified.

### Required local verification before Phase 3

From the repository root, on `gpt-branch`:

```powershell
cd backend
npm install
npm run typecheck
npm test
npm run build
cd ..
npm run typecheck
npm run build
```

Record the actual outputs and fix failures before starting Supabase CLI setup. Do not proceed to auth or database feature work until this foundation gate passes.



### Code review follow-up — request correlation and local environment loading

A post-commit review identified two gaps before the foundation can pass its verification gate:

- Fastify's incoming request-ID header was not sufficient evidence that the ID would be returned to clients. The application now generates IDs server-side and explicitly returns them as `x-request-id`; tests compare the response body ID with that header.
- The development scripts now use Node 22's built-in optional environment-file loading, so the documented `.env.example` copy step actually works without adding a dotenv dependency.

The error handler also now gives safe, specific codes/messages for common 401, 403 and 409 responses. These changes are a review correction, not evidence that tests have run.


### Code review follow-up — unmatched route handling

A further review confirmed that Fastify routes unmatched requests through `setNotFoundHandler`, separately from the normal error handler. A dedicated not-found handler is now registered so 404 responses use the same safe error envelope and server-generated request ID. The existing integration test checks this contract. Automated execution is still pending.


## Milestone 9 verification feedback — first local backend run

**Status:** Initial local execution completed; one TypeScript compile error identified and corrected in source. Final rerun is pending.

### User-reported results

- Backend dependency installation completed; npm reported zero vulnerabilities.
- All 8 existing backend tests passed.
- Backend typecheck and build both failed on the same strict TypeScript error: Fastify's error-handler callback value is typed as `unknown`, but the response helper required `FastifyError`.
- npm reported an engine mismatch because the user's active Node runtime was `v20.11.0`, while this backend and one installed dependency require Node 22 or newer. The repository's selected runtime is Node `22.23.5`.

### Correction committed

- Changed the error-normalization helper to accept `unknown`.
- Added a safe status-code reader that only accesses `statusCode` after checking that the thrown value is a non-null object with a numeric status code.
- Added an integration test proving that unexpected exception details are not returned to API clients.
- Existing response mapping and server-side error logging are retained.

### Required re-verification

Use Node `22.23.5`, then run backend typecheck, tests and build again. Re-run the frontend typecheck/build after the backend gate passes. Do not mark the foundation complete until the new integration test and all compiler/build checks pass under the selected runtime.


## Phase 3 — Supabase CLI and migration tooling foundation

**Status:** COMPLETE WITH A DOCUMENTED NON-BLOCKING VECTOR LIMITATION.

### Implemented

- Pinned Supabase CLI version 3.5.0 in root npm scripts using an exact npx package version. This avoids an unpinned global CLI and does not add a runtime dependency to the frontend or backend.
- Added supabase/config.jsonc with the Supabase config schema and a local-only project identifier. No hosted project reference, database password, access token or service-role key is stored in the repository.
- Added a tracked supabase/migrations/README.md to establish SQL migration naming, immutability, clean-reset review and forward-correction rules without inventing application tables.
- Added root scripts for CLI version/config validation, local stack start/stop/status, local database reset/lint and migration creation.
- Added GitHub Actions configuration validation for changes to Supabase configuration and migration files.
- Updated the root README, implementation map and database workflow with local commands, environment separation and safety rules.
- Added ignores for Supabase CLI machine-local state.

### Deliberately not implemented

- No hosted Supabase project was created or linked.
- No application tables, auth settings, RLS policies, extensions, seed records or database functions were created.
- No hosted database was modified.
- No production migration deployment or automatic remote push was configured.
- Database TypeScript generation output location remains deferred until the first schema exists.

### Verification update — 2026-12-08

- Verified on `gpt-branch` at `1fef810a49791039bfb77e3e4c18be183500a4d4`; `HEAD` matches the local `origin/gpt-branch` tracking ref. The reviewed local port assignments are in `supabase/config.jsonc`; this verification also updates the relevant documentation.
- Volta 2.0.2, Node.js v22.23.5, npm 10.9.9 and Supabase CLI 3.5.0 were verified. `npm run supabase:validate` passed with no remotes, errors or warnings.
- Before shutdown, the BroilerOS database container was healthy and published local port 55322. Local `db:status` succeeded with no linked project. `db:lint` targeted `127.0.0.1:55322` and reported no schema errors.
- The explicitly approved local reset succeeded. The migration directory contains only its README; no seed file or BroilerOS application relation exists.
- Vector restarted repeatedly (38 restarts observed; not OOM-killed). Its Docker log source cannot reach the Docker API over IPv6 port 2375 (`Network unreachable`); centralized container-log ingestion is unavailable. No supported Vector-specific enable/endpoint option was found in the documented Supabase config schema, so no attempt was made to disable or reconfigure it.
- Docker Desktop is version 29.9.3 with about 3.63 GiB engine memory, below Supabase's documented 7 GB recommendation. Frontend/backend quality checks were not rerun because no application files were changed.
- `db:stop` exited 0 but follow-up inspection found no BroilerOS containers or Supabase network; three volumes remained. This was contrary to the no-delete safeguard. The user authorized `db:start` to recreate the stack using those volumes. The recreated database is healthy, and follow-up `db:status`/`db:lint` passed; Vector is restarting again. No second reset was run.

### Verification outcome

- The pinned CLI/version and configuration checks passed; `db:status` and post-reset `db:lint` targeted the local BroilerOS database.
- The approved reset applied no application migrations and introduced no seed data.
- The stack is currently available after its user-authorized recreation. Do not run `db:stop` again while the no-delete safeguard applies.
- Frontend/backend quality checks were not rerun because no application code changed; these checks were not required for this documentation/configuration-only pass.

**Phase 3 verdict: COMPLETE WITH A DOCUMENTED NON-BLOCKING VECTOR LIMITATION.** The approved reset and database checks passed, and the stack was restored with authorization after `db:stop` removed its containers/network; the volumes were retained. Vector log collection remains unhealthy but does not block Phase 4 database work.

## Phase 4 planning — authentication and sessions

**Status: PLANNING COMPLETE — IMPLEMENTATION NOT STARTED.**

- Added [Phase 4 — Authentication and Sessions](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md), based on the current BroilerOS source tree and official Supabase/Fastify documentation.
- Confirmed the repository has a health-only Fastify 5 backend and demo-only React 19 frontend; no auth routes, Supabase JS dependency, cookie/session/CSRF/auth-specific rate-limit plugins, auth configuration, or application migrations exist. Foundational CORS and security-header plugins were added later in Feature 4 and do not implement authentication.
- Documented that Supabase Auth owns password hashing, that session timeout settings are checked on refresh and require a Pro-or-higher hosted plan, that refresh tokens rotate, and that Supabase's default SSR cookie approach stores provider tokens in cookies and does not satisfy the current strict no-browser-token requirement as-is.
- Recommended resolving the opaque-cookie/server-side session-store design,
  origins, admin MFA/permissions, and device-management scope before
  implementation. The adopted password-reset requirement is to revoke all
  BroilerOS sessions after a successful reset and require fresh sign-in; the
  proposed pre-update revocation order remains unapproved.
- Identified stale policy statements and application-side Argon2id recommendations in older security/database documents for reconciliation before coding. The Phase 3 closure record and Supabase configuration were not changed for this planning task.
- Preserved 24 hours as the adopted email-token requirement without choosing the final expiry. Supabase references conflict: the JavaScript Auth reference cited in review reports 24 hours, while the current CLI configuration and passwordless guide state 3,600 seconds/one hour. The local config has no `auth` section, and no hosted project is linked; effective values remain unverified.
- Added a plan to inspect non-secret local and hosted expiry values and test before/after boundaries independently for confirmation, recovery, email changes, invitations, and numeric OTP templates. No configuration or email flow was changed or tested.
- Specified a 32-byte opaque cookie identifier stored only as a hash; encrypted, key-versioned provider tokens; a restricted PostgreSQL runtime role; retention and restore handling; and why PostgreSQL is preferred over Redis initially.
- Added serialized refresh leases, generation checks, atomic local persistence, and fail-closed handling for remote-success/local-write failures, ambiguous outcomes, and outages.
- Specified scanner-safe GET/POST callbacks, exact Supabase sign-out scopes/API calls, separate local/provider revocation, per-request session/JWT/account checks, and coalesced activity updates.
- Recommended mandatory TOTP MFA before initial administrator access, with invitation-only role assignment, AAL2 enforcement, and an approved lost-device/break-glass procedure.
- At the time this plan was first recorded, older security and database documents remained unchanged; the follow-up documentation reconciliation below updates the identified policy, password-ownership, and token-storage passages without changing application or database configuration.
- Closed the refresh/logout race in the plan: token writes require an active, unrevoked row plus matching generation, lease owner, fence, and deadline. Credentials returned after revocation go to the encrypted provider-revocation outbox and are never allowed to reactivate the BroilerOS session.
- Defined unique refresh lease owners, monotonic fencing, bounded request/lease timing, no takeover while a request may be in flight, and an `outcome_unknown` path that prefers reauthentication over replay.
- Added the production ES256 signing-key requirement, project JWKS retrieval/cache/rotation and outage behavior, mandatory JWT claims, and a prohibition on Supabase client auto-refresh or session persistence outside the coordinator.
- Added a database-restore runbook using an auth maintenance gate and recovery generation, pre-traffic invalidation, per-instance verification, and explicit incident-command clearance.
- Defined the private account-security projection and its trusted update/reconciliation paths through Supabase Auth responses and server-only Auth APIs, without querying internal identity tables or trusting user metadata.
- Added focused acceptance cases for refresh/revocation races, uncertain leases, signing-key rotation and outages, disabled client auto-refresh, restore drills, and account-state reconciliation. The adopted 24-hour email-token requirement and unresolved device-management choice remain unchanged.
- Added natural-expiry cleanup: deadline checks deny access immediately, a sweeper atomically expires sessions and queues encrypted provider credentials, and provider revocation retries cannot restore BroilerOS access.
- Made a local and hosted runtime-role privilege test matrix a prerequisite, covering unrelated data, DDL, migration schema, RLS bypass, PostgREST exposure, and cross-user sessions.
- Documented that pre-update password-reset revocation is a security-first proposal, not an adopted policy; approval is required because a rejected update would still log out every device. The adopted requirement remains revocation after a successful reset.
- Specified process-restart handling for a lost rotated token: mark the session unusable, do not replay the old refresh token, log only redacted operational metadata, and alert if provider revocation remains unresolved.
- No application code, dependencies, migrations, Supabase configuration, Docker state, or database state were changed. No auth behavior has been implemented or verified in this repository.

### Phase 4 documentation reconciliation

- Expanded the Phase 4 plan with a 14-stage implementation sequence, stage evidence and stop conditions, and explicit status/consequences for all seven approval gates.
- Corrected the reset flow to the adopted order: revoke BroilerOS sessions only after confirmed password-reset success; preserve sessions on definitive update failure; keep pre-update revocation unapproved; and retain ambiguous-update/local-revocation recovery as a blocker.
- Reconciled the backend flow, security architecture, database workflow, backend roadmap, onboarding guidance, and implementation map with the opaque-cookie/private-registry design and adopted account lifecycle.
- Kept the 24-hour email-token target unchanged while clarifying that local and hosted effective expiry is unverified and must be inspected/tested across confirmation, recovery, email changes, and invitations.
- No source code, dependencies, migrations, Supabase configuration, Docker state, database state, or deployment configuration were changed. Authentication remains unimplemented; only documentation consistency was updated.

## Milestone 10 — Secure API foundation

**Status:** Implemented and verified on `feature/secure-api-foundation`. No hosted service or development server was contacted.

### Delivered

- Added strict `CORS_ALLOWED_ORIGINS` parsing. Origins must be canonical; wildcard, path-bearing, credential-bearing, malformed, and non-HTTPS production origins fail configuration. Production requires at least one approved HTTPS origin.
- Registered Fastify 5-compatible CORS and Helmet plugins. CORS allows only configured origins, `GET`, and no custom request headers; credentials remain disabled.
- Added API security headers, including `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`. HSTS and CSP remain intentionally disabled.
- Set a 1 MiB Fastify request-body limit and verified the normalized 413 response.
- Redacted request headers and common password, token, API-key, client-secret, and session-token fields from Pino logs. Request bodies are not logged. Unexpected 5xx diagnostics include a safe error name and request ID without raw exception messages or stacks.
- Deferred CSRF enforcement and auth-specific rate limits to Feature 5, after the session contract is implemented and approved.

### Verification

- `npm --prefix backend test` — passed, 17 tests.
- `npm --prefix backend run typecheck` — passed.
- `npm --prefix backend run build` — passed.
- `npm run typecheck` — passed.
- `npm run build` — passed; Vite reported the existing 534.39 kB JavaScript chunk-size warning.
- `git diff --check` — passed.
- The production origin values remain deployment configuration; no domain was invented or committed.

## Milestone 11 — Auth session foundations (Feature 5a)

**Status:** Feature 6a implementation is in progress. Request-scoped database client and repository boundaries are implemented; final verification is pending.

### Delivered

- Added server-only `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and production-required `SUPABASE_SECRET_KEY` environment validation.
- Added a Supabase server client factory with browser persistence, auto-refresh, and URL session detection disabled.
- Added a timestamped private session-registry migration with opaque SHA-256 cookie identifier hashes, 90-day rolling expiry, 180-day absolute expiry, provider credential storage fields, indexes, RLS, and browser-role revocation.
- Added opaque identifier generation, HttpOnly host-scoped session cookies, registry expiry/revocation operations, protected-session resolution, bounded refresh coordination interfaces, and sanitized identity context.

### Verification

- `npm --prefix backend test` — 43 synthetic unit/integration tests passed after the protected-session additions.
- `npm --prefix backend run typecheck` — passed.
- `npm run db:lint` — not passed: the local Postgres service reported `StatusDbNotReadyError` and an unhealthy database container.
- Live migration execution, hosted provider validation, real credential encryption, and database-backed session integration remain unverified and require an operational local/hosted Supabase environment.

### Feature 6a database access foundation

- Added a request-scoped Supabase client factory that rejects missing or malformed
  provider access tokens and attaches the verified token as the bearer
  authorization context.
- Added a normal repository factory that cannot receive a privileged client or
  browser-chosen account/owner/role fields.
- Added `npm run db:verify:access` as a read-only local Supabase SQL harness.
  The harness found RLS enabled, zero `anon`/`authenticated` table privileges,
  and the reviewed private-session indexes.
