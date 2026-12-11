# Frontend-to-Backend API Contract

**Status:** Phase 1 design document — proposed contract, not implemented  
**Branch:** `gpt-branch`  
**Last reviewed:** 2026-12-08

This document translates the existing frontend data-source interfaces into a proposed Fastify API boundary. It is grounded in the current source files and must be reconciled with the database workflow, security architecture and approved product decisions before endpoint implementation.

## 1. Purpose and non-goals

The frontend already has two injectable data-source boundaries. Preserve them:

- Farmer workspace: `src/data/workspace.ts` and `src/data/WorkspaceDataProvider.tsx`
- Administrator workspace: `src/data/admin.ts` and `src/data/AdminDataProvider.tsx`

The frontend must not connect directly to PostgreSQL or Supabase. It must not contain service-role credentials or make authorization decisions. Page components should continue calling typed data-source methods; live adapters will translate those calls into HTTP requests to Fastify.

This document does not define the final SQL schema, exact JSON payloads, permission matrix, shared-farm membership model, offline synchronization protocol, or notification delivery provider. Those remain gated decisions.

## 2. Verified frontend contract inventory

### 2.1 Farmer contract

Source: `src/data/workspace.ts`

The contract exposes these operations:

| Existing method | Proposed API operation | Authentication / authorization |
|---|---|---|
| `getSnapshot()` | `GET /api/v1/farmer/workspace?farmId=:farmId` | Verified farmer session; selected farm must be owned by the user; response scoped to that farm |
| `updateProfile(profile)` | `PATCH /api/v1/farmer/profile` | Verified user; allowlisted profile fields only |
| `updatePreferences(preferences)` | `PATCH /api/v1/farmer/preferences` | Verified user; own preferences only |
| `createRecord(record)` | `POST /api/v1/farms/:farmId/records` | Verified farm access; validate record type, batch relationship and quantities |
| `retryRecord(recordId)` | `POST /api/v1/farms/:farmId/records/:recordId/retry` | Verified farm access; idempotent and server-controlled sync operation |
| `createBatch(batch)` | `POST /api/v1/farms/:farmId/batches` | Verified farm access; house must belong to farm and be eligible |
| `createExpense(expense)` | `POST /api/v1/farms/:farmId/expenses` | Verified farm access; validate amount/date/category |
| `createSale(sale)` | `POST /api/v1/farms/:farmId/sales` | Verified farm access; validate quantity, price, weight and flock availability atomically |
| `createListing(listing)` | `POST /api/v1/marketplace/listings` | Verified user and authority to publish for the farm |
| `createEnquiry(enquiry)` | `POST /api/v1/marketplace/listings/:listingId/enquiries` | Authenticated buyer initially; validate listing status and prevent self-enquiry if that rule is approved |
| `saveGuide(guideId)` | `PUT /api/v1/farmer/saved-guides/:guideId` | Verified user; guide must be publicly available |
| `removeSavedGuide(guideId)` | `DELETE /api/v1/farmer/saved-guides/:guideId` | Verified user; own saved-guide relation |
| `removeAllSavedGuides()` | `DELETE /api/v1/farmer/saved-guides` | Verified user; own saved-guide relations only |
| `unblockPerson(personId)` | `DELETE /api/v1/farmer/blocked-people/:personId` | Verified user; own block relation only |

The product decision is approved: one farmer account may own and operate multiple farms. The live API therefore needs farm discovery/creation and an explicit active-farm context. Proposed supporting operations are `GET /api/v1/farms` and `POST /api/v1/farms`; the workspace read uses the selected farm ID. Mutation requests must include the selected farm context (path or a validated request context), and the server must independently verify that the authenticated user owns that farm. Never trust a farm ID merely because it came from frontend state. The current frontend provider contract will need a coordinated extension for farm selection and farm creation.

### 2.2 Farmer read model

The current `UserWorkspaceSnapshot` contains:

- farmer profile
- one farm and its houses
- batches
- production records
- expenses and sales
- marketplace listings and enquiries
- knowledge guides and saved-guide IDs
- blocked people
- preferences
- tasks
- photo count

The proposed `GET /api/v1/farmer/workspace` is a compatibility read model for the existing screens, not a reason to put all those domains in one database table or query. Its service should compose data from domain repositories and enforce authorization separately for each resource.

**Important separation:** marketplace discovery and public knowledge browsing have different access rules from private farm records. Do not expose private farm fields by returning the entire farmer snapshot to an unauthenticated marketplace visitor. A dedicated public marketplace read endpoint and public guide endpoints will be needed when those visitor flows are implemented.

### 2.3 Administrator contract

Source: `src/data/admin.ts`

| Existing method | Proposed API operation | Required server control |
|---|---|---|
| `getOverview(period)` | `GET /api/v1/admin/overview?period=7d|30d` | Admin authentication and explicit overview permission |
| `getHealth()` | `GET /api/v1/admin/health` | Admin operational permission; expose only approved operational metadata |
| `handleSyncIssue(issueId)` | `POST /api/v1/admin/sync-issues/:issueId/actions` | Permission check, allowed action validation, audit |
| `getFarms(query)` | `GET /api/v1/admin/farms?search=...&district=...` | Farm-support/monitoring permission; minimize personal data |
| `requestFarmSupport(farmId, reason)` | `POST /api/v1/admin/farms/:farmId/support-requests` | Explicit support permission, reason required, audit; does not itself grant farm access |
| `getModeration()` | `GET /api/v1/admin/marketplace/moderation` | Marketplace moderation permission |
| `decideReport(reportId, decision, reason)` | `POST /api/v1/admin/marketplace/reports/:reportId/decision` | Moderation permission, valid transition, reason, audit and atomic listing/report changes |
| `getKnowledgeReview()` | `GET /api/v1/admin/knowledge/review` | Knowledge review permission |
| `createGuide(input)` | `POST /api/v1/admin/knowledge/guides` | Guide-management permission; validated content metadata |
| `assignReviewer(guideId, reviewerId)` | `PUT /api/v1/admin/knowledge/guides/:guideId/reviewer` | Assignment permission; veterinary qualification rules enforced server-side |
| `publishGuide(guideId)` | `POST /api/v1/admin/knowledge/guides/:guideId/publish` | Publish permission; source/review/veterinary checks enforced server-side |
| `getAuditAccess()` | `GET /api/v1/admin/audit-access` | Separate audit and data-request permissions; field-level restrictions |
| `inviteAdmin(email, role)` | `POST /api/v1/admin/invitations` | Owner/invitation permission; role allowlist and invitation workflow |
| `reviewDataRequest(requestId)` | `POST /api/v1/admin/data-requests/:requestId/review` | Data-request permission, valid state transition and audit |

These paths are proposed resource boundaries, not implemented routes. Exact permissions for `owner`, `moderator` and `content_reviewer` must be approved before any admin endpoint is enabled. Frontend role types are not authorization policy.

## 3. Authentication and request conventions

- Browser/PWA calls the Fastify BFF over HTTPS using the approved HttpOnly session cookie.
- The browser never receives the Supabase service-role key or uses it to query the database.
- Fastify resolves and verifies the session before protected route handlers run.
- User identity is derived from the verified session, never from a request body, query parameter or caller-selected role.
- Mutating cookie-authenticated requests require the approved CSRF and origin protections.
- All request bodies, path parameters and query parameters use runtime schemas (TypeBox/Fastify JSON Schema).
- Responses use a consistent envelope and safe error format; never expose database errors, SQL, secrets or stack traces.
- API version prefix: `/api/v1`.
- Dates and timestamps must have documented formats. Monetary amounts are UGX integer minor units only if the schema explicitly defines that convention; do not silently convert or round financial values.
- IDs are opaque identifiers. Possession of an ID does not imply access.

## 4. Data integrity rules surfaced by the demo implementation

The demo adapter contains business behavior that must not be lost when replacing it with live persistence:

1. Bird counts are whole numbers.
2. Losses, removals and sales must not exceed the available live flock.
3. Flock balances must not become negative, including under concurrent requests.
4. A house cannot receive a second active batch while it already has one.
5. Feed purchases can create both a production record and a feed expense; the live operation must be atomic if that combined behavior remains the approved product rule.
6. A sale can reduce live bird count and complete a batch/release its house; these related state changes must be atomic.
7. Weight input in grams is normalized to kilograms in the demo path; the API contract must settle one canonical storage unit and conversion boundary.
8. A marketplace listing must validate positive whole-bird quantity and price, supported price basis, availability date and optional average weight.
9. Enquiries must reference a valid listing and retain sender/recipient visibility rules. The demo currently stores an outgoing enquiry only; incoming/outgoing inbox behavior needs explicit read-model design.
10. Knowledge publishing requires a review state, source confirmation, review date, reviewer assignment and veterinary sign-off when required. These checks must be server-side.
11. Admin moderation decisions require a non-empty reason and update report/listing/audit state coherently.
12. Admin data-request review must be a valid state transition and be audited.

The demo adapter is illustrative, not a complete business specification. Where it makes assumptions (for example, choosing the first active batch), the production rule must be explicitly confirmed rather than copied blindly.

## 5. Contract gaps and decisions required before implementation

| Gap / decision | Why it matters | Required resolution |
|---|---|---|
| Farm onboarding | No explicit create-farm method exists in `UserWorkspaceDataSource` | **Decision approved:** a farmer account may own multiple farms. Add farm list/create/select workflows to the provider/API contract; define onboarding details and validation |
| Active farm selection | Several methods omit farm ID | **Decision approved:** support multiple owned farms. Add explicit selected-farm context and require server-side ownership checks for every farm-scoped request |
| Farm ownership and membership | Current snapshot exposes one farm; shared access is not specified | **Decision approved:** one account can own multiple farms. Initial access is owner-only; shared access by additional users remains unapproved and deferred |
| Public marketplace | Listings are embedded in a private workspace snapshot | Define public browse endpoint and which seller/farm fields are public |
| Buyer identity and enquiries | Demo creates outgoing enquiries; inbox/read semantics are not complete | Define whether buyers must authenticate and who can read/reply to an enquiry |
| Batch association for records/sales | Demo selects the first active batch implicitly | Require explicit batch selection or define deterministic server-side selection rules |
| Sale/financial model | Demo accepts caller-provided revenue | Define authoritative revenue calculation, discounts/fees, payment and correction rules |
| Feed purchase semantics | Demo creates record plus expense | Confirm whether this is one atomic domain operation and define amount/unit-price fields |
| Offline records and retry | Current `local` status and `retryRecord` are preview concepts | Design idempotency, conflict resolution, ordering and device identity before enabling offline writes |
| Admin permission matrix | Only role names exist | Approve exact permissions and separation of duties |
| Admin support access | Requesting support is not the same as granting access | Define approval, time limit, scope, reason, audit and revocation before any support impersonation/access |
| Data export/deletion | Admin UI exposes request concepts | Define requester verification, scope, legal retention, approval and completion workflow |
| Notifications | UI shows a placeholder | Define event types, recipient rules, preferences, deduplication and delivery provider separately; SMS excluded |
| Photos/storage | Snapshot has only a photo count | Define private/public media policy, upload authorization, limits and storage provider |
| Tasks/reminders | Snapshot includes tasks and preferences include reminders | Define whether tasks are derived, scheduled or manually created; server owns notification eligibility |
| API failure behavior | Provider exposes a single snapshot error string | Define retryable vs non-retryable errors, partial-load strategy and user-safe messages |

Do not silently fill these gaps in code. Record an explicit product decision first.

## 6. Provider integration strategy

Keep the current demo adapters as development fixtures until the live API adapter is verified.

Proposed implementation sequence:

1. Define shared API response/error types and the typed HTTP client.
2. Add an authentication/session provider that can represent loading, unauthenticated and authenticated states.
3. Implement a live farmer adapter that satisfies `UserWorkspaceDataSource`.
4. Implement a live admin adapter that satisfies `AdminDataSource`, but only after the admin permission matrix is approved.
5. Inject live adapters through the existing provider props.
6. Add route-level authentication and admin navigation guards for user experience; server enforcement remains authoritative.
7. Add integration tests proving that page actions persist and that unauthorized cross-farm/admin requests are denied.
8. Keep demo mode explicit and visibly separate; never silently fall back to demo data after a production API failure.

Avoid changing page components unless a verified contract gap requires it. If an interface must change, update the contract, adapter, provider, page call sites and tests together.

## 7. Security acceptance criteria

Before any live data feature is released:

- Unauthenticated requests cannot read or mutate private farmer data.
- A farmer cannot access another farm by changing a path ID, body ID or query parameter.
- A farmer cannot call any admin endpoint, regardless of frontend route access.
- Every admin operation checks an explicit server-side permission.
- RLS policies are tested with real `anon` and `authenticated` database roles and the verified user JWT context.
- Service-role credentials are absent from browser bundles and frontend environment variables.
- Cookie, CSRF, CORS, session expiry, renewal and revocation behavior are tested in the deployed domain arrangement.
- Repeated submissions cannot duplicate financial or flock-changing operations.
- Related ledger, flock, house, moderation and audit writes are atomic where required.
- Logs and errors do not leak credentials or private records.

## 8. Source files reviewed

- `src/data/workspace.ts`
- `src/data/WorkspaceDataProvider.tsx`
- `src/data/admin.ts`
- `src/data/AdminDataProvider.tsx`
- `src/App.tsx`
- `src/main.tsx`
- `package.json`
- `README.md`
- `vite.config.ts`

Related architecture documents:

- [Implementation Map](./IMPLEMENTATION_MAP.md)
- [Backend Roadmap](./BACKEND_ROADMAP.md)
- [Backend Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md)
- [Security Architecture](./SECURITY_ARCHITECTURE.md)
- [Database Workflow](./DATABASE_WORKFLOW.md)
- [Current Architecture](./ARCHITECTURE.md)
- [Implementation Log](./IMPLEMENTATION_LOG.md)

## 9. Phase 1 exit gate

Phase 1 is complete only when:

- The frontend contracts have been inventoried and mapped to proposed API operations.
- The identified contract gaps have explicit decisions or are deliberately deferred.
- The database design can support the agreed operations and integrity rules.
- Authentication and authorization requirements are linked to every protected operation.
- The implementation map and implementation log point to this contract.

No backend route or database migration should be generated merely from the proposed paths in this document. First reconcile the open decisions with the product owner and the database model.


## 10. Follow-up source-level verification: exact farmer method inputs

A second pass against the complete `UserWorkspaceDataSource` declaration confirms the exact signatures:

```ts
getSnapshot(): Promise<UserWorkspaceSnapshot>;
updateProfile(profile: FarmerProfile): Promise<void>;
updatePreferences(preferences: Partial<WorkspacePreferences>): Promise<void>;
createRecord(record: NewRecord): Promise<void>;
retryRecord(recordId: string): Promise<void>;
createBatch(batch: NewBatch): Promise<void>;
createExpense(expense: NewExpense): Promise<void>;
createSale(sale: NewSale): Promise<void>;
createListing(listing: NewListing): Promise<void>;
createEnquiry(enquiry: NewEnquiry): Promise<void>;
saveGuide(guideId: string): Promise<void>;
removeSavedGuide(guideId: string): Promise<void>;
removeAllSavedGuides(): Promise<void>;
unblockPerson(personId: string): Promise<void>;
```

The input types also confirm:

- `NewRecord` contains date, type, detail, quantity, unit, optional sampleCount and optional purchaseAmount. It does **not** contain a batch ID or farm ID.
- `NewBatch` contains name, placedOn, placementCount, houseId and optional targetSale. It does **not** contain a farm ID.
- `NewExpense` contains date, category, amount and description. It does **not** contain a farm ID or batch ID.
- `NewSale` contains date, quantity, unitPrice, totalWeightKg, weightBasis, revenue, buyer and payment. It does **not** contain a farm ID or batch ID.
- `NewListing` contains title, quantity, price, priceBasis, place, availableOn and averageWeightKg. It does **not** contain an owner farm ID; the server must derive ownership from the authenticated user's authorized farm context.
- `NewEnquiry` contains listingId, buyerName, contact and message. Sender identity and recipient must be server-derived where the user is authenticated.
- `updateProfile` accepts a complete `FarmerProfile`, including display fields that currently duplicate farm name/location. The live API must separate account-profile fields from authoritative farm fields and avoid trusting client-supplied identity/email values.

### Consequence for API adapter design

The existing interfaces are not sufficient to select among multiple farms or batches explicitly. The first live adapter must not invent an active-farm or active-batch selection rule.

Before enabling the corresponding writes, choose one of these compatible approaches:

1. **Single-farm first release:** enforce one farm per farmer account in the service/database and resolve the farm from the authenticated account. Batch-dependent records still need a defined batch-selection rule or an interface extension.
2. **Explicit active context:** add a deliberate selected-farm/selected-batch context to the frontend provider contract and pass the selected resource ID in the request. The server independently verifies access.
3. **Explicit IDs per command:** extend mutation input types to include the relevant farm and/or batch ID, then authorize those IDs on the server. This is the clearest approach for future multi-farm use, but requires coordinated provider/page updates.

A request path containing `:farmId` does not mean the current method supplies that ID. The live adapter must obtain it through an explicitly approved context or the method contract must be extended. Never infer it from a list's first element or from whichever batch happens to be active.

For `retryRecord(recordId)`, the adapter can use a record-ID route and let the server load the record's farm/batch scope before authorizing the retry. The client does not need to supply a farm ID for that lookup, and the server must not treat possession of the record ID as permission.

### Demo behavior requiring special caution

The demo implementation contains selection and normalization behavior that is not part of the TypeScript input contract:

- It selects an active batch for some record operations.
- It normalizes weight from grams to kilograms.
- It may create a feed expense as part of a feed-purchase record.
- It updates flock counts and may complete a batch/release a house after a sale.

These behaviors must be verified in the full demo implementation and approved as domain rules before being reproduced by the live API. They are not authorization rules and must not be treated as authoritative business policy solely because the preview currently does them.

## 11. Phase 1 reconciliation status

**Status: contract inventory and proposed API mapping documented; Phase 1 remains open.**

Completed:
- Exact farmer data-source method signatures and mutation input shapes inspected.
- Admin data-source method inventory inspected.
- Proposed resource-oriented API boundary documented.
- Authentication, authorization, privacy and integrity requirements attached to the proposed operations.
- Contract gaps and implementation gates recorded.

Still required:
- Decide one-farm versus multi-farm account behavior and whether farms support multiple users.
- Decide how a user selects the farm and batch for mutations; do not infer this from the current single-farm demo snapshot.
- Reconcile marketplace buyer/enquiry behavior and public listing projection.
- Approve the admin permission matrix and support-access workflow.
- Approve the first-release domain operations and their transaction/idempotency boundaries.
- Reconcile these decisions with the logical database model before producing domain migrations.

No production API routes, SQL migrations or backend code have been created by this audit.


## 12. Approved product decision: multiple farms per farmer account

**Decision:** A farmer account may create, own and operate more than one farm.

### Required behavior

- One authenticated user can own zero, one or many farms.
- A newly registered farmer may complete account verification before creating their first farm.
- The user can view the farms they own and deliberately select the farm they are currently working in.
- Farm-scoped dashboard data and mutations must be restricted to the selected farm.
- Switching farms changes the active workspace context; it must not merge records, batches, expenses, sales or listings across farms.
- A user must not gain access to another user's farm by guessing or submitting its ID.
- The backend derives the acting user from the verified session and checks ownership for every farm-scoped read/write.
- A farm has its own houses, batches, production records, expenses, sales and farm-owned marketplace listings.
- User-level profile/preferences remain account-scoped unless a field is explicitly defined as farm-specific.

### Required contract changes before live integration

The existing frontend data source currently exposes one `farm` in `UserWorkspaceSnapshot` and mutation methods that omit farm IDs. It must be extended deliberately, not patched with a hidden "first farm" assumption.

At minimum, design and test:
- A farm list/read operation.
- A farm creation operation.
- An explicit active-farm selection/context.
- A farm-scoped workspace snapshot.
- Farm IDs in farm-scoped commands or a strongly typed selected-farm context used by the adapter.
- Server ownership checks and RLS policies for every farm-scoped operation.

The API may use `GET /api/v1/farms`, `POST /api/v1/farms`, and `GET /api/v1/farmer/workspace?farmId=...` as proposed paths. These remain design proposals until schemas and response DTOs are approved.

### Access model boundary

This decision approves multiple farms per account; it does **not** approve shared farm access. For the first implementation, farm ownership is one user per farm and access is owner-only. Farm membership/invitations, staff roles, family access and cross-account collaboration remain deferred. The logical schema should not block a future membership table, but no shared-access permissions should be implemented until separately approved.

### Data-model implications

- `farms.owner_user_id` (or equivalent ownership reference) is required.
- Index farms by owner and creation/status fields used by farm selection.
- Every farm-owned table carries a farm scope, directly or through a constrained parent relationship.
- Composite foreign keys/constraints prevent cross-farm house, batch, record, expense and sale relationships.
- RLS must scope farm rows and all child rows to the authenticated owner.
- Account-level profile data must not duplicate authoritative farm name/location.
- Farm deletion/archive and transfer-of-ownership behavior remain separate decisions.

This is an approved product requirement. The exact SQL schema and provider changes still require design review and tests.


## Approved farm and house setup contract

The exact first-release form fields and workflows are settled in [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md).

- Farm creation requires a farm name and a district/city administrative ID. Sub-county/division/town council, parish/ward and village/cell are optional cascading IDs; region/sub-region are derived from the maintained UBOS dataset. Optional description is capped at 500 characters.
- Farm names are not unique per owner. Account phone is not copied into farm data.
- Farm creation does not create a house. A farm with zero houses is valid and can be selected as the active workspace.
- House creation is a separate farm-scoped operation. It requires a 1–40 character name unique within that farm after trimming/case normalization. Planned capacity is optional and must be a positive whole number when supplied.
- The live provider must expose farm list/create/select and house list/create capabilities (or equivalent explicit typed operations); no implicit first-farm selection is permitted when multiple farms exist.
- Create retries must be idempotent or safely recover the already-created resource before retrying. A failed workspace refresh after a successful create must not resubmit the create operation.
- The backend derives owner identity from the verified session and validates administrative IDs and farm ownership. Client IDs are selectors, not authorization.

Proposed house routes: `GET /api/v1/farms/:farmId/houses` and `POST /api/v1/farms/:farmId/houses`. These are design proposals, not implemented endpoints.

Farm archive/deletion, ownership transfer, shared memberships, active-farm persistence across devices, house edit/delete and the one-active-batch-per-house rule remain separately gated decisions.


## Approved farm, house and batch lifecycle contract

The first-release lifecycle rules are specified in [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md):

- Add owner-authorized farm archive/restore operations. Archive is blocked while active batches exist; it pauses active farm listings and preserves all history. Hard delete and ownership transfer are not supported.
- Active farm selection is stored per device/browser as a convenience preference only. The backend validates owner and non-archived status on every request. If no valid selection exists and multiple farms are available, return/show an explicit farm picker rather than choosing the first farm.
- Add owner-authorized house update (rename/capacity) and archive/restore operations. House archive is blocked while an active batch exists. Preserve house, batch and record history.
- Enforce at most one active batch per house with a concurrency-safe PostgreSQL constraint. Explicit completion releases the house for another batch; target date alone never completes it.
- Do not expose hard-delete, merge, ownership-transfer or shared-membership operations in the first release.

These are approved product rules. Endpoint naming and response DTOs should be finalized during API schema design; no routes or handlers are claimed implemented.
