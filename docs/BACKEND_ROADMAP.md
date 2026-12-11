# BroilerOS Backend Roadmap

**Status:** Planning document — no backend is implemented by this roadmap  
**Repository:** `trustjonathan/BroilerOS`  
**Last reviewed:** 2026-12-08  
**Primary constraint:** Build backend capabilities against the screens and typed frontend contracts that already exist. Do not redesign completed UI, invent product requirements, or mark a preview interaction as a live feature.

---

## 1. Purpose and rules of this roadmap

The frontend screen set is treated as complete for this phase. The work now is to replace preview-only data and actions with secure, persistent, validated backend behavior while keeping the existing screen structure and English/Luganda experience.

This roadmap is grounded in the current repository:

- React 19, TypeScript, Vite and React Router 7.
- i18next with English and Luganda resources.
- Farmer data contract in `src/data/workspace.ts`.
- Farmer provider in `src/data/WorkspaceDataProvider.tsx`.
- Admin data contract in `src/data/admin.ts`.
- Admin provider in `src/data/AdminDataProvider.tsx`.
- Farmer, profile and admin routes in `src/App.tsx`.
- Current route and preview limitations in `docs/ARCHITECTURE.md` and `docs/IMPLEMENTATION_LOG.md`.

### Non-negotiable implementation rules

1. **Inspect before implementing.** Re-read the relevant frontend type, page, provider, and existing tests before defining or changing an API contract.
2. **Keep the UI.** Backend work fills existing data/action boundaries. A backend task is not permission to redesign a completed screen.
3. **No invented business rules.** Do not invent poultry performance targets, mortality thresholds, vaccination schedules, financial formulas, subscription rules, district lists, or marketplace policies. Record unresolved rules as decisions requiring farmer/domain validation.
4. **No success-shaped mocks in live mode.** A write is successful only after the server confirms it and the frontend refreshes or reconciles the authoritative result.
5. **No client-side security.** Route visibility, React providers, disabled buttons, and TypeScript types are not authentication or authorization.
6. **No premature microservices.** Start with a modular monolith and one relational data store unless measured requirements later justify another boundary.
7. **Use the selected stack consistently.** Backend and database choices recorded in section 4 are approved architecture decisions. Do not introduce a competing ORM, migration framework, database or hosting service without a documented decision to change the architecture.
8. **English and Luganda remain supported.** Store language-neutral codes and values; translate labels and messages at the presentation boundary.
9. **Uganda-first data handling.** Monetary values are UGX in the current UI. Dates, phone numbers, district/location fields, units, and number formatting must be validated and handled consistently; do not silently reinterpret user input.
10. **SMS is not part of this roadmap.** Do not add SMS providers, SMS costs, SMS settings, or SMS delivery paths. Reminder delivery channels remain out of scope until explicitly decided.
11. **No external buyer messaging or payment processing in the first backend slice.** Marketplace listings and enquiry records can be persisted only to the extent defined below; do not claim that a message was delivered to another user or that a payment was processed.
12. **Document reality.** Update this roadmap and `docs/IMPLEMENTATION_LOG.md` when implementation decisions, verified behavior, or blockers change.

---

## 2. Verified current state and backend gaps

### 2.1 What exists

| Area | Verified implementation | What it does not yet provide |
| --- | --- | --- |
| Farmer workspace | `UserWorkspaceDataSource`, `UserWorkspaceSnapshot`, demo adapter | No server, durable storage, account isolation, or server validation |
| Admin workspace | `AdminDataSource`, admin provider, demo adapter | No authenticated admin identity, permission checks, persistent actions, or authoritative metrics |
| Records | Record types, creation flow, local/sample status | No durable write, device queue, sync protocol, or server-side flock ledger |
| Farm and batches | Farm, houses and batch types; batch creation preview | No multi-farm ownership model or database constraints |
| Money | Expense and sale types; preview totals | No verified accounting rules, immutable financial history, or authoritative reporting |
| Marketplace | Listing and enquiry types and preview screens | No publication workflow, ownership enforcement, moderation enforcement, or real communication delivery |
| Knowledge | Guide and saved-guide UI contracts | No approved article corpus or publication service |
| Profile/settings | Profile, preferences, blocked people and data screens | No account lifecycle, durable preference storage, or executable privacy requests |
| Admin | Health, farms, moderation, knowledge review, audit/access UI | No real operational metrics, RBAC, durable audit trail, or completed data-request execution |
| PWA | Manifest and auto-update registration | No offline database, reliable background sync, or conflict resolution |
| Localization | English/Luganda resources and language selector | Luganda wording still requires fluent-speaker and farmer review |

### 2.2 The core open ports to fill

The following are the actual integration seams already present in the frontend:

- `UserWorkspaceDataSource` in `src/data/workspace.ts`.
- `WorkspaceDataProvider` injection point in `src/data/WorkspaceDataProvider.tsx`.
- `AdminDataSource` in `src/data/admin.ts`.
- `AdminDataProvider` injection point in `src/data/AdminDataProvider.tsx`.

The backend must provide implementations of these contracts, or a deliberate versioned replacement with matching UI behavior. Page components should continue consuming domain data and invoking typed actions; they should not contain raw HTTP calls or database logic.

### 2.3 Existing preview behavior that must not be mistaken for requirements

- Demo data is illustrative and resets on reload.
- The demo adapter updates a shared in-memory snapshot so screens look consistent within a session.
- The demo adapter currently contains sample farms, batches, records, expenses, marketplace listings, admin metrics and audit entries.
- The UI has controls for reminders and enquiry preferences, but a real delivery channel has not been approved.
- Admin support access, moderation decisions, guide publication, invitations and data requests currently mutate preview state only.
- The current sample district list and region mapping are not a complete authoritative Uganda geography dataset.
- The UI's displayed figures and current calculation behavior are not evidence that the underlying business formulas have been validated.

---

## 3. Product scope for the first backend release

### In scope

1. Account registration, sign-in, sign-out, session renewal and password recovery.
2. Server-side authorization and account/farm data isolation.
3. Farmer profile and preferences.
4. Farm, house and broiler batch lifecycle.
5. Daily farm records and their effect on flock balances.
6. Expense and sale persistence, with clearly defined calculations only after their rules are approved.
7. Read models for the existing dashboard, farm, records and money screens.
8. Saved guides and approved knowledge content only when verified content is supplied.
9. Marketplace listing persistence and enquiry persistence, with ownership and moderation controls.
10. Admin roles, audit events, moderation, guide review and data-request workflow.
11. API validation, consistent errors, logging, backups, monitoring and automated tests.
12. A safe migration path from demo data source to live API source.

### Explicitly out of scope until separately approved

- SMS and SMS-based reminders.
- Payment gateway integration, escrow, wallet, mobile-money collection or payouts.
- Live chat, push delivery, email delivery or guaranteed enquiry notifications.
- AI-generated poultry advice or automated diagnosis.
- Veterinary treatment recommendations or automatically generated vaccination schedules.
- Publicly available knowledge articles without source review and approval.
- Multi-tenant supplier inventory, supplier ordering, procurement or a full supply-chain marketplace.
- Subscription billing, paid plans and usage enforcement.
- Microservices, event streaming infrastructure and a separate analytics warehouse.
- Automatic import of historical farm records from external systems.

---

## 4. Architecture and technology decision gate

Selected: Supabase managed PostgreSQL, Supabase Auth email/password for initial sign-in, Render as the backend deployment target with GitHub as the source repository, **TypeScript on Node.js with Fastify**, **`@supabase/supabase-js` as the backend data-access client**, and **Supabase CLI SQL migrations**. Ordinary farmer requests use a user-scoped Supabase client carrying the verified user's JWT so PostgreSQL RLS applies. Privileged server operations use a separately isolated server-only client only when explicitly required. The backend remains the only application API exposed to the PWA. Notification delivery provider/channels remain undecided; SMS is excluded.

### 4.1 Required architecture shape

### Selected backend runtime and framework

- **Language:** TypeScript.
- **Runtime:** Node.js (use a currently supported LTS release compatible with the selected Fastify major version and Render runtime).
- **HTTP framework:** Fastify. It is selected for its low-overhead request handling, plugin encapsulation and built-in schema-based validation/serialization.
- **Request schemas:** use JSON Schema with TypeBox and the Fastify Type Provider so runtime validation and TypeScript inference share the same definitions. Treat schemas as trusted application code; never compile schemas supplied by users.
- **Architecture:** modular monolith. Keep route handlers thin; put business rules in domain/service functions and persistence in repositories/data-access modules.
- **Performance rule:** keep request handlers asynchronous and I/O-bound; avoid blocking CPU work, unnecessary middleware and large dependency bundles. Add background workers/queues only when an approved task genuinely needs them.
- **Accuracy rule:** TypeScript types alone are not input validation. Validate all external inputs at runtime, enforce critical invariants again in PostgreSQL constraints/transactions, and test calculations and authorization boundaries.
- **No premature microservices.** Start with one Render web service and one Supabase PostgreSQL project; split only when measured operational needs justify it.

Fastify's documentation describes it as a low-overhead framework and documents its TypeScript/type-provider and compiled schema validation approach. This supports the project's lightweight/fast requirement without sacrificing input validation. See [Fastify TypeScript](https://fastify.dev/docs/latest/Reference/TypeScript/), [Fastify validation and serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) and [Fastify Type Providers](https://fastify.dev/docs/latest/Reference/Type-Providers/).

Deployment topology:

```text
GitHub repository (source of truth)
        |
        | deploy on approved push / merge
        v
Render (backend application, HTTPS)
        |
        | verified Supabase Auth JWT / server-side service calls
        v
Supabase PostgreSQL + RLS
        |
        +-- Supabase Auth (email/password)
```

Render hosts the backend application; Supabase remains the managed PostgreSQL and Auth platform. Keep database credentials, Supabase secret/service-role keys and other secrets in Render environment variables or an approved secret store. Never commit them to GitHub or expose them through the Vite client bundle. Configure production deployment from the intended GitHub branch and document build, start, health-check and rollback commands.

Use a **modular monolith** for the first release:

```text
React PWA
  |
  | HTTPS / JSON API
  v
Backend application
  |
  +-- Identity and access
  +-- Farmer profiles and preferences
  +-- Farms, houses and batches
  +-- Daily records and flock ledger
  +-- Expenses, sales and reporting
  +-- Marketplace listings and enquiries
  +-- Knowledge and saved guides
  +-- Admin, moderation and audit
  +-- Data requests
  |
  +-- Relational database
  +-- Private file storage (only when a real upload flow is approved)
  +-- Background worker/queue (only when an approved asynchronous task needs it)
```

Modules share one deployment and one database initially, but own their validation, service logic and persistence boundaries. Do not let one module write directly into another module's tables without going through its application/service boundary.

### 4.2 Selected data-access and migration decisions

Complete and record an ADR (Architecture Decision Record) for each item:

| Decision | Evidence to collect | Acceptance condition |
| --- | --- | --- |
| Backend runtime/framework | TypeScript + Node.js + Fastify selected; verify supported Node LTS on Render, schema validation, testing and maintainability | Owner can run, debug, test and deploy the Fastify service confidently |
| Database | Relational constraints, transactions, backup/restore, hosting cost and operational support | Supports transactions and referential integrity for farm/record/financial data |
| Data access layer | `@supabase/supabase-js`, generated database types, user-JWT propagation and isolated privileged operations | RLS applies to user-scoped requests; no privileged key reaches the browser or normal request path |
| Authentication/session strategy | Browser/PWA behavior, secure cookie support, password recovery and account lifecycle | Session secrets are not exposed to browser JavaScript; CSRF protections are defined where applicable |
| Hosting/runtime | Render service configuration, Uganda user latency, HTTPS, logs, deploy rollback and cost | Recoverable deployment with documented operations |
| GitHub-to-Render deployment | Branch protection, build/start commands, environment variables, deploy trigger and rollback | Reproducible deployment from the approved repository branch |
| File storage | Need for farm/listing photos, private access, file size/type limits and deletion | No public bucket or unrestricted upload path |
| Background jobs | Concrete approved asynchronous jobs and retry requirements | No queue is introduced without a real job requiring it |

**Do not add Prisma, Drizzle, TypeORM, Kysely or another ORM/query builder to the initial implementation.** The selected Supabase client and SQL migration workflow are intentionally the smallest coherent stack. Reopen this decision only if measured query complexity or transaction requirements justify it.

### 4.3 Data access implementation rules

**Selected client:** `@supabase/supabase-js` in the Fastify backend. Use the Supabase Data API from the server rather than opening a general-purpose PostgreSQL connection pool for ordinary application reads and writes.

- Use the selected BFF session design: the PWA sends only an opaque HttpOnly session identifier to Fastify; the private durable registry validates the BroilerOS session and stores encrypted provider credentials. All refreshes use the fenced server-side coordinator. The browser does not receive Supabase access or refresh tokens.
- After session verification, create a request-scoped Supabase client and forward that request's verified access token in its `Authorization` header. Disable browser-style session persistence and never share mutable user auth state between requests.
- Verify identity with the Supabase Auth method supported by the pinned client version (for example, verified `getClaims()` or `getUser()` where a fresh Auth-server record is required). Never trust `getSession().user` alone or a JWT merely because it can be decoded locally.
- Ordinary farmer queries and writes must run under the caller's JWT and PostgreSQL `authenticated` role so `auth.uid()` and RLS policies enforce row access. Service-layer checks must still verify farm membership/ownership and business permissions.
- Never accept a user ID, role, farm owner ID or authorization scope from request data as the source of identity. Derive the actor from the verified token and the resource scope from database relationships.
- Keep any secret/service-role client in a separate server-only module with a narrow interface. Do not expose it as a general repository dependency, do not use it for ordinary farmer CRUD, and do not allow it to silently bypass RLS. Every privileged call needs an explicit authorization check, reason and audit event where appropriate.
- Generate TypeScript database types from the reviewed Supabase schema using the Supabase CLI and commit the generated type file. Use these types in data-access modules; they do not replace TypeBox runtime validation or database constraints.
- Keep Supabase calls inside domain-specific repositories/adapters. Fastify route handlers call services; services enforce business rules and call repositories. React screens never call Supabase directly and never contain database queries.
- `supabase-js` does not provide a general multi-statement transaction API. Any operation that must update multiple rows atomically (for example flock ledger and batch balance, or financial record plus audit event) must be implemented as a reviewed PostgreSQL function/RPC or another explicitly transactional server-side database operation. Prefer `SECURITY INVOKER`; if `SECURITY DEFINER` is genuinely required, pin a safe `search_path`, restrict EXECUTE grants, validate `auth.uid()`/permissions inside the function and test it as an attacker would.
- Use query-builder filters with bound values. For complex SQL, use reviewed migration-defined functions/views rather than concatenating request values into SQL.

**Selected migration system:** Supabase CLI with version-controlled SQL migration files under `supabase/migrations/`. Use `supabase/config.toml` for local project configuration and `supabase/seed.sql` only for deterministic non-production seed data. Local development and tests use the Supabase CLI local stack. Apply reviewed migrations to hosted environments through a protected, explicit deployment step (`supabase db push` or the current supported equivalent); do not make undocumented production schema changes in the Dashboard.

Migration rules:

1. One ordered, timestamped SQL migration per coherent schema change; commit it with the application change that depends on it.
2. Review table grants, RLS enablement/policies, indexes, constraints, functions and triggers in the same change as the schema they protect.
3. Test a clean database reset and an upgrade from the previous migration state before merge. Add database-level authorization tests (pgTAP or equivalent) for RLS and privileged functions.
4. Generate and commit TypeScript database types after schema changes; CI should detect stale generated types.
5. Keep production migration credentials separate from Render runtime secrets. Restrict them to maintainers/protected CI, never to the browser or normal API process.
6. Prefer forward-fix migrations over automatic destructive rollback. For risky changes, use expand/migrate/contract: add compatible schema, backfill safely, deploy code, then remove obsolete schema in a later reviewed migration.
7. Never edit an already-applied migration to change production history. Add a new migration.
8. Do not place real farmer data, passwords, production admin identities or secrets in seed files.

The initial implementation does not need an ORM, a second migration framework, a separate database driver or a custom connection pool. Add one only through a reviewed architecture change supported by concrete requirements.

See [Backend Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md) for the proposed folder tree, Fastify plugin order, cookie/CSRF design, exact request lifecycle, module responsibilities and test matrix.

### 4.4 Architecture qualities required regardless of stack

- HTTPS only in deployed environments.
- Strict input validation at the API boundary.
- Explicit authentication and authorization on every protected operation.
- Database foreign keys, unique constraints and transactions for related writes.
- Server-generated identifiers and timestamps.
- UTC timestamps in storage; convert for display using a documented timezone policy.
- Consistent API error envelope and request correlation ID.
- Structured logs that exclude passwords, tokens, private message content and unnecessary personal data.
- Supabase CLI SQL migrations checked into version control and applied through a protected deployment workflow.
- Automated backup and restore verification.
- Environment-specific secrets outside source control.
- Health/readiness endpoints that do not expose secrets or personal data.
- Rate limits for authentication, recovery, public marketplace access and other abuse-sensitive operations.
- No trust in client-supplied role, owner ID, farm ID or calculated totals.

---

## 5. Domain model to implement

This is a logical model derived from current frontend concepts. It is not a claim that these tables already exist. Final columns, nullability and constraints must be settled against approved workflows before migrations are written.

### 5.1 Identity and access

**User**
- Stable server-generated ID.
- Email/login identifier and normalized unique form if email login is confirmed.
- Password hash or external identity reference, never plaintext password.
- Account status and lifecycle timestamps.
- Created/updated timestamps.

**FarmerProfile**
- User relationship.
- Display name, phone, about/profile text and language preference as appropriate.
- Do not use email or phone as the primary key.

**AdminMembership**
- User relationship, assigned admin role, status, granted/revoked timestamps and actor.
- Roles must be checked by the backend on every admin operation.

The UI currently defines admin role concepts: `owner`, `moderator`, and `content_reviewer`. Map permissions to these roles explicitly before enabling real admin routes. A role name alone is not a permission policy.

### 5.2 Farm structure

**Farm**
- Owner relationship.
- Name and approved location fields.
- Status and timestamps.

**FarmMembership** (only if shared access by multiple people is approved)
- Farm, user, membership role/status and grant/revoke history.
- Do not implement shared farm access merely because it seems useful; decide whether a farm can have multiple users first.

**FarmHouse**
- Farm relationship, name, capacity and status.

**Batch**
- Farm and house relationship.
- Name, placement date, target sale date if entered, initial placement count and lifecycle status.
- The frontend's current batch fields include birds alive, losses, feed used, average weight and cycle days. Treat these as derived/read-model values or ledger-backed values only after the source-of-truth rules are defined. Avoid storing multiple independently editable copies of the same fact.

Database constraints must prevent a house from having more than one active batch if that remains the approved farm workflow. The server must verify the house belongs to the farm and the acting user has access.

### 5.3 Daily farm records and flock ledger

The current `WorkspaceRecordType` values are:

- `losses`
- `removal`
- `feed`
- `feedPurchase`
- `weight`
- `health`
- `water`
- `note`

A persisted **FarmRecord** should carry:
- Server-generated ID.
- Farm, batch and author relationships.
- Record type, event date/time, detail and typed quantity/unit fields.
- Creation/update timestamps.
- Client-generated idempotency key for safe retries.
- Sync/processing state where required.
- Provenance: who entered it and whether it was edited/corrected.

Do not store every record as an untyped free-text blob. Keep the original entered detail, but validate typed values according to record type.

**Flock ledger requirement:** bird placement, mortality and removals must be represented as auditable events. Current demo code decreases `birdsAlive` for losses/removals and increases losses only for mortality. A live implementation must perform the corresponding transaction atomically and reject a count that would make the flock negative. Corrections must not silently overwrite history; define a reversal/correction event policy.

**Feed requirement:** distinguish feed delivered/consumed from feed purchased. The demo code adds feed purchases to expenses and adds feed records to `feedUsedKg`; this is useful evidence of two different concepts, not sufficient to define inventory accounting. Do not invent stock valuation or feed conversion calculations.

**Weight requirement:** keep the unit explicit and normalize to one canonical storage unit only after defining precision and rounding. The demo converts grams to kilograms. Validate positive values and sample count, but do not introduce target-weight warnings without an approved source.

**Health records:** persist the activity and observation entered by the farmer. Do not turn a health record into a diagnosis or treatment recommendation.

### 5.4 Financial records

**Expense**
- Farm/batch relationship where the workflow identifies a batch.
- Date, category, amount, currency and description.
- Current categories: `feed`, `transport`, `labour`, `other`.
- Currency currently displayed as UGX; persist an explicit currency code rather than infer it from a formatted string.

**Sale**
- Farm/batch relationship, date, quantity, unit price, total weight where provided, weight basis, revenue, buyer label and payment status.
- Current payment statuses are `pending` and `paid`; these are farmer-entered record states, not proof of a bank/mobile-money transaction.
- Validate arithmetic and rounding only after the sale calculation rules are agreed. Do not assume revenue is always quantity multiplied by unit price because the UI also accepts total weight and a weight basis.

Financial records must not be silently deleted or rewritten after reporting. Define correction and audit behavior before enabling edits/deletes.

### 5.5 Marketplace

**MarketplaceListing**
- Owner farm and creating user.
- Listing title, quantity, price, price basis, average weight if supplied, location, availability date and status.
- Current price bases: `bird`, `kg-live`, `kg-dressed`.
- Status values currently shown: `active`, `paused`, `sold`.
- The server determines ownership and which status transitions are allowed.

**MarketplaceEnquiry**
- Listing relationship, sender and recipient identities where accounts exist, contact details where intentionally shared, message body, direction/read state and timestamps.
- Validate that the listing is visible and accepting enquiries.
- Do not expose private contact details to unrelated users.
- Persisting an enquiry does not mean it has been delivered as a notification. UI copy must remain honest until a delivery channel is separately approved.

**Moderation**
- Report, report reason, decision, decision reason, actor and timestamps.
- Removal/warning/dismissal actions require permission and a reason.
- Keep the original listing/report history for audit; a removed listing should not vanish from the audit trail.

### 5.6 Knowledge

**KnowledgeGuide**
- Title, description, topic, body, source citation/reference, review status, reviewer, review date, veterinary-review requirement/sign-off and publication timestamps.
- Current topics include feeding, health, housing, records, selling and business.
- The existing admin preview requires source confirmation, a review date, reviewer assignment and qualified veterinary sign-off where a guide requires it. Preserve these gates in the real service.
- Only published guides are visible to farmer-facing knowledge pages.
- No article content should be invented to populate the currently empty knowledge screen.

**SavedGuide**
- User and guide relationship with uniqueness constraint.
- Saving/removing a guide must be scoped to the authenticated user.

### 5.7 Preferences, privacy and audit

**UserPreference**
- Theme, weight unit, reminder preference/time, enquiry-reply preference, phone-sharing preference and language where approved.
- Reminder preference is only a stored preference until a delivery channel is approved. Do not imply a reminder was sent.
- Do not add SMS fields or SMS infrastructure.

**BlockedPerson**
- Blocking user and blocked user relationships, with created timestamp.
- The current UI exposes unblocking. Define the actual effect on marketplace visibility/enquiries before enabling blocking as a security feature.

**AuditEvent**
- Actor, action, target type/ID, reason, timestamp, request ID and relevant before/after metadata with sensitive values excluded.
- Append-only for normal application operations. Only authorized system maintenance may alter retention through a documented process.

**DataRequest**
- Requesting user, request kind (export/delete as currently previewed), status, received/due/completed timestamps, reviewer/processor and outcome.
- A status change to “in review” is not completion. Export and deletion must be real, verified workflows with authorization, identity checks and audit evidence.

---

## 6. UI-to-backend coverage matrix

The screen set is already implemented. Each row below identifies the backend responsibility required to make its existing UI meaningful.

| Existing route/screen | Current frontend source | Backend capability required | Completion evidence |
| --- | --- | --- | --- |
| `/dashboard` Dashboard | `DashboardPage`, `UserWorkspaceSnapshot` | Authenticated farm summary, active batch summary, recent records/tasks and approved derived metrics | Values match persisted source records; empty/loading/error states work |
| `/farm` Farm | `FarmPage` | Farm, house and batch reads; create batch; validate active-house constraint | Create/reload shows the same batch; invalid house/count is rejected server-side |
| `/records` Records | `RecordsPage` | Filtered/paginated record reads; create record; idempotent retry; correction policy | Record survives reload/device session; duplicate retry creates no duplicate event |
| `/money` Money | `MoneyPage` | Expense and sale CRUD/read model; validated totals | Totals reconcile to stored entries and documented calculation rules |
| `/knowledge` Knowledge | `KnowledgePage` | Published guide search/list/detail | Only approved published guides appear; empty state remains correct |
| `/marketplace` Marketplace | `MarketplacePage` | Public/authorized listing search; own listing create/update/pause/sold; moderation visibility | Seller can manage only own listing; filters return real listings |
| `/marketplace/inbox` Inbox | `MarketplaceInboxPage` | Enquiry list, create, sender/recipient scoping and status | User sees only enquiries they are entitled to see; no false delivery claim |
| `/profile` Profile | `ProfileOverviewPage` | Authenticated profile and farm summary | Profile belongs to current user and persists |
| `/profile/edit` Edit profile | `ProfileEditPage` | Profile update and validation | Invalid fields rejected; successful update is returned from server |
| `/profile/settings` Settings | `ProfileSettingsPage` | Persist preferences; language preference if backend persistence is chosen | Settings survive sign-in on another device where intended; no unapproved reminder delivery |
| `/profile/data` Data/storage | `ProfileDataPage` | Account data summary, export request/status and actual export generation | Export contains only authorized account data and is downloadable securely |
| `/profile/privacy` Privacy/safety | `ProfilePrivacyPage` | Block list, privacy controls, data export/delete request workflow | Requests are authenticated, auditable and have explicit completion states |
| `/profile/saved` Saved guides | `SavedGuidesPage` | Save/remove/list saved published guides | Saved state is user-specific and durable |
| `/admin` Overview | `AdminOverviewPage` | Aggregated operational metrics from real records | Metrics are query-backed, time-window definitions documented, no fixture values |
| `/admin/health` Health | `AdminHealthPage` | Operational health, sync backlog/errors, service status and version distribution | Values come from real instrumentation/jobs, not seeded demo metrics |
| `/admin/farms` Farms | `AdminFarmsPage` | Authorized farm search/list and reason-gated support access | Every support access is authorized, time-bounded if access is granted, and audited |
| `/admin/moderation` Moderation | `AdminModerationPage` | Report queue, listing/user moderation and decisions | Role-gated decisions persist with reasons and audit events |
| `/admin/review` Knowledge review | `AdminReviewPage` | Guide draft/review/assignment/publication workflow | Review gates and veterinary sign-off enforced by server |
| `/admin/audit` Audit/access | `AdminAuditPage` | Audit search, role management, invitations and data-request review | Least-privilege permissions; append-only audit; real data-request status |

**Important:** the current admin data contracts include fields that may not have a real source until instrumentation exists (for example storage use, p95 latency, app-version distribution, stuck-record counts and backup status). Do not fill them with made-up production values. Show “unavailable/not measured” or a truthful empty state until the measurement exists.

---

## 7. API contract plan

The routes below are a proposed API surface to be reviewed against the final domain decisions. They are not existing endpoints. Use one consistent version prefix, such as `/api/v1`, after the framework is selected.

### 7.1 API conventions

- JSON request/response bodies.
- Authentication required by default; explicitly mark only approved public reads as public.
- Server derives the acting user from the authenticated session.
- Never accept `userId`, `ownerId`, role or authorization scope from the client as proof of access.
- Use stable resource IDs and cursor/page pagination for potentially large lists.
- Use ISO 8601 dates/timestamps with explicit semantics. Date-only farm events should remain date-only if no time was entered.
- Use an idempotency key for record creation and any retryable operation that can create duplicate data.
- Return field-level validation errors so existing forms can display actionable feedback.
- Use transactions for multi-entity operations, especially flock changes, feed-purchase-plus-expense creation, moderation decisions and audit writes.

### 7.2 Proposed endpoint groups

**Identity**
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/refresh` (only if token/session design requires it)
- `POST /api/v1/auth/password/forgot`
- `POST /api/v1/auth/password/reset`
- `GET /api/v1/me`

Use the selected opaque-cookie BFF pattern: a host-only HttpOnly, Secure,
SameSite cookie contains only a random session identifier; Fastify validates it
against the private durable session registry, which keeps encrypted provider
credentials and serializes refresh. The PWA calls Fastify with credentials
included and never receives Supabase tokens. Require CSRF protection for
state-changing requests and exact-origin CORS. Select and test compatible
cookie/security plugin versions before production. Farmer registration,
verification and email-only recovery policies are adopted; the effective
email-link expiry remains unverified, and password reset revokes sessions only
after confirmed success. SMS is excluded. See [Backend Structure and
Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)
and the [Phase 4 plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md).

**Farmer workspace**
- `GET /api/v1/workspace` — aggregate snapshot for the current user's permitted farm context.
- `GET /api/v1/profile`
- `PATCH /api/v1/profile`
- `GET /api/v1/preferences`
- `PATCH /api/v1/preferences`

The aggregate workspace response may be retained to minimize frontend changes, but it must be assembled from authorized records and should not become an excuse to return unbounded histories.

**Farm and batches**
- `GET /api/v1/farms`
- `POST /api/v1/farms` only if farm creation is part of the approved onboarding flow.
- `GET /api/v1/farms/{farmId}`
- `PATCH /api/v1/farms/{farmId}`
- `GET /api/v1/farms/{farmId}/houses`
- `POST /api/v1/farms/{farmId}/batches`
- `GET /api/v1/farms/{farmId}/batches`
- `GET /api/v1/batches/{batchId}`

Do not add house creation/edit routes until the corresponding workflow is agreed and represented in the UI.

**Records**
- `GET /api/v1/farms/{farmId}/records` with date, batch, type and pagination filters.
- `POST /api/v1/farms/{farmId}/records`
- `GET /api/v1/records/{recordId}`
- `POST /api/v1/records/{recordId}/retry` only if a real client sync queue needs a server retry operation.
- A correction endpoint/event only after the correction policy is approved.

**Money**
- `GET /api/v1/farms/{farmId}/expenses`
- `POST /api/v1/farms/{farmId}/expenses`
- `GET /api/v1/farms/{farmId}/sales`
- `POST /api/v1/farms/{farmId}/sales`
- `GET /api/v1/farms/{farmId}/financial-summary`

**Knowledge**
- `GET /api/v1/guides` — published guides only for farmer access.
- `GET /api/v1/guides/{guideId}`
- `GET /api/v1/me/saved-guides`
- `PUT /api/v1/me/saved-guides/{guideId}`
- `DELETE /api/v1/me/saved-guides/{guideId}`

**Marketplace**
- `GET /api/v1/listings` — public fields only, with approved filters and pagination.
- `POST /api/v1/listings`
- `GET /api/v1/listings/{listingId}`
- `PATCH /api/v1/listings/{listingId}` — owner only.
- `POST /api/v1/listings/{listingId}/enquiries`
- `GET /api/v1/me/enquiries`
- `POST /api/v1/listings/{listingId}/reports` after report submission rules are agreed.

**Privacy**
- `GET /api/v1/me/data-summary`
- `POST /api/v1/me/data-exports`
- `GET /api/v1/me/data-exports/{requestId}`
- `POST /api/v1/me/data-deletion-requests`
- `GET /api/v1/me/data-requests`

**Admin** — all endpoints require server-side role and permission checks.
- `GET /api/v1/admin/overview`
- `GET /api/v1/admin/health`
- `GET /api/v1/admin/farms`
- `POST /api/v1/admin/farms/{farmId}/support-access-requests`
- `GET /api/v1/admin/moderation`
- `POST /api/v1/admin/reports/{reportId}/decision`
- `GET /api/v1/admin/guides`
- `POST /api/v1/admin/guides`
- `PATCH /api/v1/admin/guides/{guideId}/review`
- `POST /api/v1/admin/guides/{guideId}/publish`
- `GET /api/v1/admin/audit-events`
- `GET /api/v1/admin/roles`
- `POST /api/v1/admin/invitations`
- `GET /api/v1/admin/data-requests`
- `POST /api/v1/admin/data-requests/{requestId}/review`

These names are a starting contract proposal. Do not create every endpoint mechanically: confirm each one against a screen action and a domain rule, then implement only the necessary operations.

### 7.3 Standard response and error behavior

Success responses should have a stable documented shape, for example:

```json
{
  "data": {},
  "meta": {
    "requestId": "server-generated-correlation-id"
  }
}
```

Errors should have a stable shape, for example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The submitted data is invalid.",
    "fieldErrors": {
      "quantity": "Enter a whole number."
    },
    "requestId": "server-generated-correlation-id"
  }
}
```

The examples define shape only, not actual error codes/messages. Final codes must be centralized and documented. Do not leak stack traces, SQL errors, tokens or internal service details.

---

## 8. Frontend integration plan: close the existing ports

Do not spread fetch calls across page components.

### 8.1 Add one API infrastructure layer

Proposed frontend areas (create only after confirming the existing tree):

```text
src/
  data/
    workspace.ts                 # Existing domain types and source contract
    WorkspaceDataProvider.tsx   # Existing injection point
    admin.ts                     # Existing admin contract
    AdminDataProvider.tsx        # Existing injection point
    api/
      apiClient.ts               # Base URL, credentials, JSON and error handling
      workspaceApiSource.ts      # Implements UserWorkspaceDataSource
      adminApiSource.ts          # Implements AdminDataSource
      dtoMappers.ts              # API DTO <-> existing UI domain mapping
```

The proposed names are not existing files. Keep the adapter layer small and aligned to the current project style.

### 8.2 Adapter responsibilities

**`apiClient`**
- One base URL configuration.
- Include credentials according to the chosen session design.
- Parse JSON and non-JSON errors safely.
- Normalize server errors into typed client errors.
- Attach request IDs to logs/support diagnostics.
- Handle 401/403/404/409/422/429/5xx distinctly.
- Never log credentials or sensitive payloads.

**`workspaceApiSource`**
- Implements every method in `UserWorkspaceDataSource`.
- Calls only the corresponding API endpoints.
- Maps response DTOs to current domain models.
- Does not invent fallback data when a request fails.
- Reports `mode: 'live'` only when the live implementation is actually configured.

**`adminApiSource`**
- Implements every method in `AdminDataSource`.
- Uses the authenticated admin session.
- Never relies on hidden navigation as access control.
- Maps missing/unmeasured telemetry to an explicit unavailable state rather than fabricated values.

**Providers**
- Keep provider responsibilities: load snapshot, expose source, refresh, and surface loading/error states.
- Add stale-request protection and action pending/error state where needed.
- Do not silently keep stale data after an authorization failure.
- A successful write followed by a failed refresh must be shown as “saved, refresh failed” only when the server confirmed the write.

### 8.3 Route and screen compatibility

The current route definitions in `src/App.tsx` should remain stable while the adapters are introduced. Do not rename routes or move screen components as part of backend integration unless a verified technical issue requires it.

---

## 9. Offline/PWA strategy

The app is installable, but offline record capture and synchronization are not implemented. Do not label the app “offline capable” until this section is delivered and tested.

### Stage 1 — Online-only live backend

- Require a working connection for writes.
- Keep explicit loading, retry and error states.
- Do not mark a record as synced before server confirmation.
- Keep the UI honest when the connection is lost.
- This stage is safer than pretending a local write is synchronized.

### Stage 2 — Offline record capture (only after Stage 1 is stable)

Before implementation, decide:
- Which record types may be entered offline.
- Whether batch/farm metadata must already be cached.
- How long local data is retained.
- What happens when the user signs out or changes account.
- How users identify and resolve rejected/conflicting records.
- Whether images are included (not assumed).

Required behavior:
- Local durable queue with client-generated unique IDs/idempotency keys.
- Explicit local/pending/synced/failed/conflict states.
- Retry with bounded backoff for transient network failures.
- Server idempotency to prevent duplicate records.
- Validation errors remain visible and require correction; do not retry them forever.
- Conflict handling for batch closure, flock count changes and other state-dependent records.
- A sync status visible in the existing records/health surfaces.
- No silent data loss when the PWA is updated or storage is unavailable.

Do not implement “last write wins” for flock counts or financial records. Resolve conflicts using domain events and explicit correction workflows.

---

## 10. Security, privacy and admin boundaries

### 10.1 Authentication

- Passwords must be securely hashed with a maintained password-hashing algorithm and parameters.
- Use secure session handling appropriate for a browser/PWA.
- Rate-limit login and recovery endpoints.
- Prevent account enumeration in recovery responses.
- Invalidate sessions on password reset and account disable where required.
- Never store plaintext passwords or session secrets in local storage.

### 10.2 Authorization

Implement and test ownership checks at the service/data-access layer for every farm-scoped operation. A guessed farm, batch, record, listing or enquiry ID must not expose another user's data.

Admin permissions must be explicit. Suggested permission categories to decide and record:
- View operational dashboard.
- View farm metadata.
- Request temporary support access.
- Moderate listings/reports.
- Create/review/publish knowledge guides.
- Manage admin invitations/roles.
- Review privacy/data requests.
- Read audit events.

Do not grant all permissions to every admin role. Define a role-permission matrix before enabling production admin accounts.

### 10.3 Support access

The current UI asks for a reason before support access. A reason alone is not authorization.

Before support access is implemented, decide:
- Whether support access means metadata only or access to farmer records.
- Who can approve it.
- Whether farmer consent is required.
- Duration and automatic expiry.
- Whether access is read-only.
- What is visible to the farmer.
- Which fields must be masked.
- How every access and viewed resource is audited.

Until these are decided, keep support access as unavailable in live mode.

### 10.4 Privacy and retention

- Collect only fields required by an approved workflow.
- Define retention periods before implementing deletion.
- Export only data belonging to the authenticated user and any explicitly authorized shared farm.
- Verify the requester before releasing an export or executing deletion.
- Define legal/operational retention exceptions before promising immediate deletion.
- Audit requests and completion without copying sensitive exported content into logs.
- Do not expose admin audit or user personal data through public endpoints.

### 10.5 Marketplace safety

- Validate listing fields and allowed status transitions.
- Ensure only the owner can change or pause a listing.
- Enforce report/moderation actions server-side.
- Prevent enquiry spam with rate limits and abuse controls.
- Do not publish phone numbers unless the user explicitly chose to share them.
- Do not claim buyer/seller verification unless a real verification process exists.

---

## 11. Validation and business-rule register

These are rules supported by the current demo behavior and are candidates for server enforcement. Confirm them against real farmer workflows before treating them as final production policy.

| Current evidence | Backend validation candidate | Decision still required |
| --- | --- | --- |
| Batch placement count is positive and whole | Reject zero, negative, non-finite and fractional bird counts | Maximum supported count and capacity policy |
| One active batch is assigned to a house in demo flow | Prevent a second active batch in the same house | Whether multiple batches per house will ever be allowed |
| Loss/removal counts are whole birds | Reject fractions and values greater than currently available birds | Correction/reversal policy and event ordering |
| Feed/weight values are unit-aware | Validate unit/type combinations and canonical conversion | Precision, rounding and supported units |
| Weight sample count is a positive whole number | Validate when supplied | Minimum/maximum sample policy |
| Feed purchase adds an expense in demo | Persist purchase and expense atomically if this remains intended | Whether feed inventory/stock is in first release |
| Expenses require positive amount in demo | Reject non-positive/non-finite amount | Whether zero-value adjustments are supported |
| Sale has quantity, price, weight basis and payment state | Validate supplied fields and preserve explicit basis | Exact revenue formula, rounding and edit/correction rules |
| Listing uses one of three price bases | Validate basis and required price/quantity fields | Listing expiry, allowed locations, moderation rules |
| Admin decisions require reasons in demo | Require non-empty reason and authorized actor | Reason length, appeal process and retention |
| Veterinary review gate exists in demo | Enforce qualified reviewer sign-off for guides marked as requiring it | Who can qualify/approve veterinary reviewers |
| Guide publishing requires source, review date and reviewer | Enforce all gates on server | Source citation format and review interval |
| Reminder time uses 24-hour format in demo | Validate time format | Whether/when a reminder delivery channel will be offered |

Do not add numeric poultry thresholds, FCR, mortality alerts, profit forecasts, target weights, vaccination dates or medical guidance until their formulas/sources and user-facing interpretation have been reviewed and documented.

---

## 12. Reliability, observability and operations

### Required before a real pilot

- Centralized structured application logs.
- Request/correlation ID propagated from API response to server logs.
- Error tracking with personal data and secrets scrubbed.
- Health endpoint for process health and readiness endpoint for critical dependencies.
- Database connection and migration health checks.
- Automated database backups with documented retention.
- At least one restore rehearsal before onboarding real farms.
- Deployment rollback procedure.
- Environment variable inventory and secret rotation instructions.
- Rate limiting and abuse monitoring.
- Monitoring for authentication failures, API error rate, slow requests, failed writes and database availability.

### Server-enforced notifications

Notification decisions must not be trusted to the browser. The backend must determine whether an event qualifies for notification, whether the recipient is authorized to receive it, what content may be disclosed, and whether the event has already been processed. Persist notification events/delivery state where required; use idempotency to prevent duplicates and enforce retries/rate limits server-side. The client may display authorized notifications but must not create privileged notifications or choose arbitrary recipients. Notification channels and delivery providers are not selected yet. SMS is explicitly out of scope for the initial release. Do not activate push/email delivery merely because a demo type contains a `push_email` service identifier.

### Admin health screen

The existing health UI should consume measured operational data only. Define the source and calculation for each metric before exposing it:
- API/database/file-storage/backup status.
- Sync backlog and oldest waiting item (only after a real sync queue exists).
- API error percentage and p95 latency.
- App version distribution (only if clients report version safely).
- Storage usage (only if measured).
- Push/email status is not to be enabled merely because the demo type contains a `push_email` service identifier.

If a metric is not implemented or cannot be measured, return an explicit unavailable state. Do not return plausible sample percentages.

---

## 13. Testing strategy and release gates

### 13.1 Test layers

1. **Unit tests:** validators, domain services, flock ledger calculations, money calculations after approval, permission checks and DTO mapping.
2. **Database integration tests:** constraints, transactions, migrations, rollback and query scoping.
3. **API tests:** authentication, authorization, validation, error envelope, idempotency and pagination.
4. **Frontend adapter tests:** each data-source method maps requests/responses correctly and preserves failure behavior.
5. **Screen integration tests:** each existing route renders real API data, loading, empty, error and retry states.
6. **End-to-end tests:** farmer onboarding, create farm/batch, add daily records, add expense/sale, profile update, marketplace listing/enquiry, admin review and privacy request.
7. **Security tests:** cross-user IDOR, privilege escalation, session expiry, CSRF (where applicable), rate limits, unsafe file upload (if introduced) and private data leakage.
8. **PWA tests:** install, update, connection loss, storage limits and offline behavior only after offline mode is implemented.

### 13.2 Release gates

**Gate A — Architecture approved**
- Stack decisions and ADRs committed.
- Domain rules unresolved are listed with owners and are not silently implemented.
- API conventions and auth/session design reviewed.

**Gate B — Secure foundation**
- Database migrations, health/readiness, authentication, authorization, logging and backups implemented.
- Cross-user access tests pass.
- No admin route is available to an ordinary farmer through direct API calls.

**Gate C — Core farmer workflow**
- Farm/house/batch and records persist.
- Flock ledger updates are transactional and auditable.
- Duplicate submissions do not duplicate records.
- Dashboard/farm/records screens read from live data.
- Existing English/Luganda UI works with live error messages.

**Gate D — Financial workflow**
- Expense/sale rules have written approval.
- Totals reconcile against test fixtures and hand calculations.
- Corrections are traceable.
- No payment processing is implied.

**Gate E — Supporting features**
- Knowledge publishing gates enforced.
- Marketplace ownership, enquiry privacy and moderation enforced.
- Profile, preferences, saved guides and data requests persist.

**Gate F — Admin and pilot readiness**
- Admin role-permission matrix enforced.
- Audit trail is durable.
- Operational metrics are measured.
- Backups have been restored successfully in rehearsal.
- Farmer pilot acceptance tests pass on low-cost mobile devices and unreliable connections.

A milestone is not complete because code compiles. It is complete only when its acceptance evidence is recorded.

---

## 14. Recommended implementation sequence

This order minimizes risk and avoids building infrastructure before the domain rules are known.

| Order | Work package | Why this order | Exit condition |
| --- | --- | --- | --- |
| 0 | Freeze screen scope and inventory source contracts | Prevent backend work from reopening completed UI design | Route-to-action matrix checked against current code |
| 1 | Farmer workflow validation and unresolved-rule register | Prevent wrong data model/calculations | Farmer-approved fields, lifecycle and calculation decisions |
| 2 | Architecture decision records | Avoid arbitrary framework/database selection | Stack, deployment, session and storage decisions approved |
| 3 | Backend foundation | Secure base for all modules | Migrations, config, health, logging, error handling and tests |
| 4 | Authentication and authorization | No farm data should exist behind an unprotected API | Registration/login/session/recovery and ownership tests pass |
| 5 | Farm, houses and batches | Records depend on stable farm/batch identity | Create/read batch flow and active-house rule verified |
| 6 | Daily records and flock ledger | Highest-value operational workflow; establishes trustworthy source data | Records persist, ledger transactions and idempotency tests pass |
| 7 | Dashboard and farm/records read models | Existing screens become useful from the live source | No fixture values; correct empty/loading/error states |
| 8 | Expenses, sales and financial summaries | Financial correctness depends on validated domain rules | Reconciled calculations and audit/correction behavior approved |
| 9 | Profile, preferences and saved guides | Completes supporting farmer workspace functions | Cross-session persistence and user isolation pass |
| 10 | Knowledge publishing workflow | Farmer knowledge must be source-reviewed | Review and veterinary gates enforced |
| 11 | Marketplace listings and enquiries | Build after identity, farm ownership and abuse controls exist | Ownership/privacy/moderation tests pass; no false delivery claim |
| 12 | Admin operations and audit | Depends on real users, records and role enforcement | RBAC, audit and data-request workflow verified |
| 13 | Offline capture and sync | Requires stable online APIs and domain conflict rules | Idempotent queue and conflict tests pass |
| 14 | Pilot hardening and deployment | Validate actual operating conditions | Restore rehearsal, security review and farmer acceptance pass |

**Priority note:** do not begin with admin analytics, marketplace messaging, reminders, AI or offline sync. First establish secure identity, farm/batch ownership and accurate daily record persistence.

---

## 15. Documentation and repository maintenance

Keep these documents synchronized:

- `docs/BACKEND_ROADMAP.md` — backend scope, architecture decisions, data/API plan, acceptance gates and unresolved decisions.
- `docs/SECURITY_ARCHITECTURE.md` — security requirements for database access, SQL injection prevention, authentication, authorization, admin RBAC, audit, PWA privacy and production readiness.
- `docs/DATABASE_WORKFLOW.md` — Supabase PostgreSQL data requirements, entity relationships, authentication integration, RLS policy design, admin permissions, transactions and database acceptance tests.
- `docs/ARCHITECTURE.md` — update the architecture only after stack and deployment decisions are approved; distinguish implemented from proposed components.
- `docs/IMPLEMENTATION_LOG.md` — record each completed milestone, files changed, commands/tests run, results and remaining limitations.
- `README.md` — update current status and setup instructions only when the repository actually changes.

For every backend milestone, add:
1. Date and status.
2. Product/UI behavior being connected.
3. Files and modules created/changed.
4. Database migration identifiers.
5. API routes and request/response contracts.
6. Security/authorization behavior.
7. Tests executed and exact outcomes.
8. Known limitations and next dependency.

Never update documentation to say a feature is live until the corresponding implementation and verification are complete.

---

## Adopted farmer session lifetime policy

The product decision is to minimize repeated logins for farmers:

- Persistent server-managed cookie; login survives browser close and device restart.
- 90-day inactivity expiry, renewed on valid authenticated activity.
- 180-day absolute maximum session age from original sign-in; activity does not extend this cap.
- Separate revocable sessions per device/browser.
- Logout and approved password/account-security events revoke sessions.
- Fresh authentication may be required for high-risk actions, not routine farm work.

This policy is documented in detail in [Backend Folder Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md), section 3.1.1. The policy is adopted; implementation, provider compatibility checks and security tests remain outstanding.

## 16. Open decisions — do not guess

The following questions must be resolved before the related implementation:

1. Which backend runtime/framework can the project owner maintain?
2. Which relational database and hosting arrangement meet the budget, backup and reliability requirements?
3. Is sign-in by email, phone, or another verified method? Which channel handles password recovery?
4. Can one user own multiple farms?
5. Can multiple users work on one farm? If yes, what are the roles and permissions?
6. Can a farm have multiple active batches in one house?
7. What is the exact lifecycle for a batch, including completion/closure and late records?
8. What is the correction policy for mortality/removal/weight/feed/financial records?
9. What is the approved formula and rounding policy for every financial metric shown?
10. Are feed purchases only expenses, or is feed stock/inventory required?
11. What information can a marketplace buyer see before contacting a seller?
12. Does an enquiry remain an in-app stored message only, or will a delivery channel be approved later?
13. What are the support-access consent, duration and visibility rules?
14. What data retention and deletion exceptions apply?
15. Which knowledge sources are acceptable, who reviews them, and how is veterinary qualification verified?
16. Which exact data is allowed to be captured offline, and how are conflicts resolved?
17. Which operational metrics are necessary for the admin health screen and how will each be measured?

Until answered, the related capability must remain disabled, explicitly unavailable, or limited to a non-production preview. Do not fill the gap with invented defaults.

---

## 17. Definition of backend completion

The backend phase is complete only when:

- Every existing farmer screen that claims to save or display user data is connected to an authenticated, persistent and authorized API.
- Every existing admin action is protected by explicit permissions and writes a durable audit event.
- Every displayed metric has a documented source and calculation.
- Flock and financial data are validated, transaction-safe and traceable.
- No demo fixture or preview adapter is active in production.
- Errors, loading, empty states and retries are truthful and tested.
- English and Luganda remain functional.
- Data export/deletion and account privacy workflows behave as documented.
- Backups, restore, monitoring and deployment rollback have been tested.
- Any intentionally deferred UI action is clearly identified as unavailable; it is not silently simulated.

**The goal is not to add the largest backend. The goal is to make every existing screen dependable, secure and useful without inventing product behavior.**

## Adopted account registration and email verification policy — 2026-12-08

**Status:** Product policy approved; implementation pending.

- Farmers can register themselves without an invitation.
- Administrator accounts are invitation-only; public registration cannot assign admin privileges.
- Email verification is mandatory before private farm functionality. Unverified users can access public information but cannot create farms or access private farm records.
- The adopted verification-link target is 24 hours; the effective local and hosted Supabase expiry remains unknown until inspected and tested.
- Successful verification automatically establishes the persistent server-managed BFF login session.
- Password recovery is email-only; SMS is excluded. Successful password reset revokes existing sessions.
- Changing an email address requires verification of the new address.
- Supabase Auth handles password storage and verification; email verification establishes mailbox control, not identity or farm ownership.

Implementation must inspect and test the effective local and hosted expiry for
confirmation, recovery, email changes, and invitations against the adopted
24-hour target; verify the scanner-safe callback and automatic opaque-cookie
session establishment; enforce the unverified-user access gate; revoke
BroilerOS sessions only after confirmed password-reset success; and require
new-address verification. These policies are not live until implemented and
tested.

See [Backend Folder Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md) for the detailed flow and acceptance criteria.

