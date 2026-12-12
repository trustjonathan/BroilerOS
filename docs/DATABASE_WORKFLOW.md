# BroilerOS Database Workflow and Data Requirements

**Status:** Database design plus local implementation foundations; hosted schema is not deployed
**Repository:** `trustjonathan/BroilerOS`  
**Last reviewed:** 2026-12-08  
**Related documents:** [Backend Roadmap](./BACKEND_ROADMAP.md) · [Security Architecture](./SECURITY_ARCHITECTURE.md) · [Architecture](./ARCHITECTURE.md) · [Backend Structure and Authentication Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md) · [Phase 3 CLI and Migration Workflow](./PHASE_3_SUPABASE_CLI_AND_MIGRATIONS.md)

> This document translates the existing frontend data contracts and approved security principles into a database workflow. It is not a migration file and does not claim that a database, authentication provider, RLS policy or backend already exists. The project has selected **Supabase as its managed PostgreSQL service**. This document therefore treats PostgreSQL and native PostgreSQL RLS as the target database platform. The backend uses TypeScript on Node.js with Fastify, deployed to Render. The selected initial sign-in method is **Supabase Auth email/password**. The Fastify TypeScript backend is deployed to Render from the GitHub repository. The selected data-access client is `@supabase/supabase-js`, used server-side with request-scoped user JWTs for normal data operations. The selected migration system is Supabase CLI with version-controlled SQL files under `supabase/migrations/`. Notification authorization and triggering must be enforced by trusted server-side logic; notification channels and delivery providers remain separately gated. SMS is not in scope. Do not claim any Supabase project, schema, policy or authentication flow is already deployed.

---

## 1. Purpose and design rules

BroilerOS needs to persist farmer operations without allowing one farm, farmer, buyer or administrator to access data outside their authority.

The database design must support the screens already implemented:

- Farmer dashboard.
- Farm, houses and broiler batches.
- Daily records and flock monitoring.
- Expenses and sales.
- Knowledge guides and saved guides.
- Marketplace listings and enquiries.
- Profile, preferences, blocked people and privacy requests.
- Admin overview, system health, farm search, moderation, guide review, audit and data requests.

### Non-negotiable rules

1. The database stores authoritative records; frontend demo data is not a source of truth.
2. The authenticated identity is established by the server. Never trust a client-supplied user ID, role, owner ID or admin flag.
3. Every private farm record must be scoped to a farm and an authorized user.
4. Every relationship must be protected by foreign keys and, where required, composite constraints that prevent cross-farm references.
5. RLS is defense in depth. Backend services must still perform authorization checks.
6. All user values are parameterized in database queries. No SQL concatenation of untrusted input.
7. Server-controlled fields (IDs, owner, author, role, timestamps, audit actor, calculated balances) are not client-writable.
8. Changes that affect related records must be transactional.
9. Corrections to flock and financial history must preserve an audit trail.
10. Admin access is deny-by-default and granted through controlled provisioning.
11. No SMS, payment gateway, mobile-money processing, live messaging delivery, subscription billing or unapproved notification channel is introduced by this design.
12. Do not invent poultry thresholds, formulas, vaccination schedules, accounting rules or marketplace rules. Record unresolved rules as decisions.
13. Keep the existing UI and typed data-source boundaries. Backend work fills these contracts rather than redesigning screens.
14. Database migrations must be version-controlled, reviewable, repeatable and tested against a clean database.

### Implemented 6a access boundary

- `backend/src/auth/provider.ts` creates ordinary Supabase database clients only
  from a verified, JWT-shaped provider access token.
- `backend/src/data-access/repositories.ts` provides the normal repository
  boundary. It does not accept a privileged client or browser identity fields.
- Privileged Supabase access remains limited to server-only
  session/provider operations.
- `npm run db:verify:access` is a read-only local harness for the private
  session table. It confirms RLS, zero `anon`/`authenticated` table
  privileges, and the reviewed indexes.
- Feature 6b1 adds local migrations for administrative-unit references,
  owner-only farms and houses, and pgTAP isolation/constraint tests. It does not
  add farm/house routes or deploy a hosted schema.
- Batch, record, finance and marketplace RLS policies remain future work.

### Implemented local farm and house schema foundation (6b1)

- `administrative_unit_datasets` records a source, version, optional source
  date, import timestamp and active/retired status. `administrative_units`
  stores stable codes and the district/city → subcounty/division →
  parish/ward → village/cell hierarchy.
- No production UBOS values are included. Farm writes require an active,
  versioned dataset and active, correctly nested unit codes; synthetic units
  exist only in the pgTAP test transaction.
- Farms derive `owner_user_id` from `auth.uid()`. Browser roles cannot set or
  change ownership, server timestamps, or farm IDs. Owners can read, create,
  update and archive/restore their farms; hard deletion is not granted.
- Houses reference one farm, use a generated lowercase name for per-farm
  case-insensitive uniqueness, and accept a null or positive planned capacity.
  House reads and writes are scoped through the parent farm owner; hard
  deletion and changing a house's farm are not granted.
- RLS and explicit grants protect both tables. Administrative reference tables
  are readable only by `authenticated`; no browser role can write reference
  data.
- Run `npm run db:test` for the pgTAP ownership, grants, archive, hierarchy,
  uniqueness and capacity checks. A clean migration test run requires the
  separately approved destructive `npm run db:reset`.
- Routes, provider/API mapping, batch occupancy/lifecycle, and production
  UBOS import/refresh remain out of scope.

---

## 2. Verified frontend data requirements

The following fields are derived from the existing frontend contracts, especially `src/data/workspace.ts` and `src/data/admin.ts`. They are logical requirements, not a final SQL schema. Some UI fields are display/read-model values and should not automatically become independently editable database columns.

### 2.1 Farmer workspace contract

| Existing model | Existing fields / values | Database treatment |
| --- | --- | --- |
| FarmerProfile | `id`, `email`, `name`, `farmName`, `district`, `phone`, `about` | Identity in user/account tables; farmer-facing profile fields in profile table; farm name/location in farm table. Avoid storing duplicate authoritative farm names in profile and farm. |
| Farm | `id`, `name`, `district`, `region`, `houses` | Farm table and related house rows. Region derivation requires an approved geographic reference; do not assume the current demo mapping is complete. |
| FarmHouse | `id`, `name`, `capacity`, `batchId` | House belongs to a farm. Active batch relationship should be represented through batch/house constraints, not two independently writable references. |
| WorkspaceBatch | `id`, `name`, `houseId`, `status`, `placedOn`, `targetSale`, `placementCount`, `birdsAlive`, `losses`, `feedUsedKg`, `averageWeightKg`, `cycleDays` | Batch and event/ledger records. Decide which values are source facts and which are derived projections. Do not permit conflicting manual edits to ledger-derived balances. |
| FarmRecord | `id`, `batchId`, `date`, `type`, `detail`, `quantity`, `unit`, `status`, optional `sampleCount` | Persist typed record data, author, farm and batch. `local`/`sample` are preview/sync presentation concepts, not proof of server persistence. |
| WorkspaceRecordType | `losses`, `removal`, `feed`, `feedPurchase`, `weight`, `health`, `water`, `note` | Store stable language-neutral enum/code values. Add new types only through reviewed requirements/migrations. |
| FarmExpense | `id`, `date`, `category`, `amount`, `description`; categories `feed`, `transport`, `labour`, `other` | Expense table with explicit currency code, author and farm. Batch link may be nullable if the actual workflow allows farm-level expenses. |
| FarmSale | `id`, `date`, `quantity`, `unitPrice`, `totalWeightKg`, `weightBasis`, `revenue`, `buyer`, `payment` | Sale table. Store currency and explicit units. `pending`/`paid` are user-entered statuses, not payment processor confirmation. Validate revenue rules before making it authoritative. |
| MarketplaceListing | `id`, `ownerFarmId`, `sellerName`, `title`, `price`, `priceBasis`, `quantity`, `averageWeightKg`, `place`, `availableOn`, `status` | Listing belongs to farm and creator. Seller name/place may be public display snapshots or joined fields; define whether edits to farm profile update existing listings. |
| ListingPriceBasis | `bird`, `kg-live`, `kg-dressed` | Stable code; amount and quantity must be interpreted with this basis. |
| MarketplaceEnquiry | `id`, `direction`, `listingId`, `listingTitle`, `sellerName`, `buyerName`, `contact`, `message`, `createdAt` | Persist sender, recipient, listing, body and timestamps. Direction and display names should be derived for each viewer, not stored as authority. |
| KnowledgeGuide | `id`, `title`, `description`, `topic`, `body`, `source`, `reviewedAt`, `readMinutes` | Published guide content plus source, review workflow and publication history. Only approved published guides are public to farmers. |
| BlockedPerson | `id`, `displayName`, `blockedAt` | Store the blocking user and the blocked account identity. Display name is joined/snapshotted, not the key. |
| WorkspacePreferences | `theme`, `weightUnit`, `dailyReminder`, `reminderTime`, `enquiryReplies`, `phoneSharing` | Per-user preference row. Reminder settings are preferences only; no delivery mechanism is implied. |
| WorkspaceTask | `id`, `kind`, `dueOn` | Clarify whether tasks are user-created, system-derived or preview-only before persistence. Do not generate unapproved poultry schedules. |
| Snapshot | `farmer`, `farm`, `batches`, `records`, `expenses`, `sales`, `listings`, `enquiries`, `guides`, `savedGuideIds`, `blockedPeople`, `preferences`, `tasks`, `photoCount` | API read model assembled from authorized rows. Do not create one giant JSON database row for the whole workspace. |

### 2.2 Existing farmer actions that need persistence

The current `UserWorkspaceDataSource` declares:

- `getSnapshot()`
- `updateProfile(profile)`
- `updatePreferences(preferences)`
- `createRecord(record)`
- `retryRecord(recordId)`
- `createBatch(batch)`
- `createExpense(expense)`
- `createSale(sale)`
- `createListing(listing)`
- `createEnquiry(enquiry)`
- `saveGuide(guideId)`
- `removeSavedGuide(guideId)`
- `removeAllSavedGuides()`
- `unblockPerson(personId)`

Each action must map to a documented API operation and one or more transactional database operations. The API adapter should map server DTOs back to the existing frontend contract. The frontend provider must not connect directly to the database.

### 2.3 Existing admin contract

The admin frontend currently defines role labels:

- `owner`
- `moderator`
- `content_reviewer`

Admin workflows in `src/data/admin.ts` include:

- Overview and period-based metrics.
- System health and sync issue handling.
- Farm search and support-access requests.
- Marketplace reports, listing moderation and blocked-user views.
- Knowledge guide creation, reviewer assignment and publication.
- Audit/access views, role summaries and data requests.
- Admin invitations and data-request review.

These are preview contracts. They do not establish real admin permissions or prove that the underlying operations exist.

---

## 3. Logical database domains and relationships

The following is a logical entity map. Exact table names and column types are to be finalized after the database decision.

```text
IDENTITY
  users
    |-- farmer_profiles
    |-- user_preferences
    |-- sessions / identity-provider records
    |-- admin_memberships
    |-- admin_invitations
    |-- blocked_users (blocker -> blocked user)
    |-- saved_guides
    |-- data_requests
    |-- audit_events (actor)

FARM OPERATIONS
  farms
    |-- farm_memberships (ONLY if shared farm access is approved)
    |-- houses
    |-- batches
          |-- farm_records
          |-- flock_ledger_events
          |-- expenses (optional batch link)
          |-- sales
    |-- expenses (farm-level)
    |-- marketplace_listings
          |-- marketplace_enquiries
          |-- marketplace_reports

KNOWLEDGE
  knowledge_guides
    |-- guide_review_assignments
    |-- guide_review_events
    |-- saved_guides

ADMIN / GOVERNANCE
  admin_roles / permission definitions
  admin_memberships
  admin_invitations
  support_access_requests / grants / access_events
  marketplace_reports / moderation_events
  data_requests
  audit_events

OPERATIONS
  idempotency_records
  file_metadata (only when upload feature is approved)
```

### 3.1 Identity and account tables

**users / accounts**

Required logical fields:

- Stable server-generated primary key.
- Normalized sign-in identifier(s), unique according to chosen authentication method.
- Account state (for example active, suspended, disabled, pending verification) with approved state transitions.
- Created and updated timestamps.
- Optional deactivation timestamp and reason reference, with restricted visibility.

Do not put plaintext passwords in this table. If an external identity provider is selected, store its stable subject/reference and issuer as required; do not duplicate provider secrets.

**farmer_profiles**

- User ID (one-to-one account relationship unless product requirements change).
- Display name.
- Phone number, if supplied.
- About/profile text.
- Language preference (`en` or `lg`).
- Profile timestamps.

The current `farmName` and `district` appear in FarmerProfile for display, but the farm record should be the authoritative source for farm name/location. The API can compose the existing UI profile shape without duplicating authority.

**sessions**

If the backend manages sessions itself:

- Session ID or secure token hash/reference.
- User ID.
- Created, last-used and expiry timestamps.
- Revoked timestamp and reason.
- Limited device/session metadata, avoiding unnecessary fingerprinting.

Store only the minimum needed to manage revocation and security. Session secrets must not be stored in plaintext where a hash/reference design is applicable.

**admin_memberships**

- User ID.
- Admin role identifier.
- Membership status.
- Granted by, granted at, revoked by, revoked at.
- Reason/reference for the grant or revocation.
- Optional expiry if the admin policy defines temporary admin roles.

An account is not an admin because its profile contains a role string. The server must resolve active admin membership from trusted storage and check permission on every admin operation.

### 3.2 Farm and access tables

**farms**

- Server-generated farm ID.
- Owner user ID.
- Farm name.
- Approved location fields (district and region as selected).
- Created/updated timestamps.
- Farm status where lifecycle behavior is defined.

**farm_memberships**

This table is conditional. Do not create or enable shared access until the product owner approves multi-user farm access.

If approved, it needs:

- Farm ID and user ID.
- Membership role with an explicit permission definition.
- Invitation/acceptance state.
- Granted/revoked timestamps and actor.
- Unique active membership rule.

The initial release can use a direct farm owner relationship if only one farmer account per farm is approved. Do not silently assume a shared-farm model.

**houses**

- House ID.
- Farm ID.
- Name.
- Capacity.
- Status if needed.
- Created/updated timestamps.

A house must always belong to one farm. A batch assigned to a house must belong to the same farm. The database should enforce this with composite foreign keys or an equivalent constraint, not rely only on a UI dropdown.

**batches**

- Batch ID.
- Farm ID.
- House ID.
- Name.
- Status (current UI: active/completed).
- Placement date.
- Optional target sale date.
- Initial placement count.
- Created/updated timestamps.
- Completion event/date where lifecycle rules are approved.

The current UI also shows `birdsAlive`, `losses`, `feedUsedKg`, `averageWeightKg` and `cycleDays`. Define the source of truth for each. Where values are derived from ledger events, expose them through a query/read model or a maintained projection that can be reconciled. Do not let clients independently write a balance that conflicts with its events.

### 3.3 Farm records and flock ledger

**farm_records**

Required logical fields:

- Record ID.
- Farm ID.
- Batch ID (nullable only for record types that are explicitly allowed at farm level).
- Author user ID.
- Record type code.
- Event date/time.
- Detail/notes.
- Typed quantity and unit fields.
- Optional sample count for weight records.
- Created/updated timestamps.
- Idempotency key or client operation ID for safe retry.
- Correction/reversal reference where the correction model is approved.

Record type codes currently in the UI: `losses`, `removal`, `feed`, `feedPurchase`, `weight`, `health`, `water`, `note`.

Avoid one generic untyped quantity for every domain if the record requires different data. The database may use a base record plus typed detail tables or validated structured columns, depending on the chosen ORM/database. Whichever design is chosen must enforce valid combinations of type, unit and quantity.

**flock_ledger_events**

Represent bird-count-changing events explicitly:

- Event ID.
- Farm ID and batch ID.
- Event kind (placement, mortality/loss, removal, sale, correction/reversal as approved).
- Signed or directional bird quantity with an unambiguous convention.
- Source record/sale reference.
- Event date/time.
- Actor.
- Created timestamp.
- Reversal/correction relationship where applicable.

Do not maintain a second independently editable `birdsAlive` figure. It must be derived from a well-defined opening placement and subsequent ledger events, or stored as a transactionally maintained projection with a reconciliation method.

**Important:** current demo behavior decreases the alive count for losses and removals and increments losses only for mortality. This is evidence of current preview behavior, not a complete accounting specification. Confirm the exact event model, corrections, sales allocation and concurrent-write behavior before implementing.

**Feed records:** distinguish feed used/consumed from feed purchased. The current UI's `feed` and `feedPurchase` types are separate. Do not infer stock-on-hand, inventory valuation or feed conversion ratio without approved formulas and input rules.

**Weight records:** store explicit units and a canonical normalized value only after precision and rounding are agreed. Current demo behavior converts grams to kilograms. Preserve entered unit/value if auditability requires it. Do not add target-weight warnings without approved thresholds.

**Health records:** store farmer-entered observations/activities. Do not store AI diagnosis or treatment decisions as though they were validated facts.

### 3.4 Financial tables

**expenses**

- Expense ID.
- Farm ID.
- Optional batch ID if the workflow links an expense to a batch.
- Author user ID.
- Expense date.
- Category code (`feed`, `transport`, `labour`, `other` from current UI).
- Amount in a defined numeric precision.
- Currency code (current UI displays UGX; persist an explicit currency code).
- Description.
- Created/updated timestamps.
- Correction/reversal metadata when financial correction policy is approved.

**sales**

- Sale ID.
- Farm ID and batch ID where known.
- Author user ID.
- Sale date.
- Quantity.
- Unit price.
- Currency code.
- Optional total weight and explicit weight basis (`live` or `dressed` in current UI).
- Revenue.
- Buyer label/details only to the extent intentionally collected.
- Farmer-entered payment status (`pending` or `paid`).
- Created/updated timestamps.
- Correction/reversal reference.

The current form accepts quantity, unit price, total weight, weight basis and revenue. Do not assume the revenue formula or which quantity basis controls the calculation until it is agreed. The `paid` label is not confirmation from a bank or mobile-money provider.

Use appropriate decimal precision for money and weights. Do not use binary floating-point storage for authoritative financial amounts. Decide precision and rounding policy before migrations.

### 3.5 Marketplace tables

**marketplace_listings**

- Listing ID.
- Owner farm ID.
- Creator user ID.
- Title and description if the approved UI requires it.
- Quantity and quantity unit/basis.
- Price and currency code.
- Price basis (`bird`, `kg-live`, `kg-dressed`).
- Optional average weight.
- Display location.
- Availability date.
- Status (`active`, `paused`, `sold` in current UI).
- Publication/moderation state where required.
- Created/updated timestamps.

Public listing fields must be explicitly separated from private farm fields. A public listing does not grant access to the farm's batches, finances, records or private contact information.

**marketplace_enquiries**

- Enquiry ID.
- Listing ID.
- Sender account ID if authenticated.
- Recipient/seller account ID derived from listing ownership.
- Buyer display name and contact only if intentionally collected/shared.
- Message body.
- Created timestamp.
- Read/response state only if the product workflow supports it.
- Status/retention fields only after policy is decided.

The current UI shows incoming/outgoing direction, but direction must be derived for the current viewer: sender sees outgoing; recipient sees incoming. Do not trust a client-supplied direction. An enquiry saved in the database is not proof that a notification was delivered. External messaging and delivery remain out of scope.

**marketplace_reports and moderation_events**

- Report ID.
- Listing ID.
- Reporter identity where available.
- Reason code (current preview includes `price_misleading`, `not_poultry`, `spam`).
- Report details/evidence with data minimization.
- Status and timestamps.
- Moderation event with acting admin, decision, reason and timestamp.
- Previous/new state reference for audit.

Do not delete the moderation history when a listing is removed. Restrict private reporter identity and statements to authorized moderation access.

### 3.6 Knowledge tables

**knowledge_guides**

- Guide ID.
- Title, description, topic and body.
- Source citation/reference.
- Workflow status (draft, in review, published and any approved states).
- Author.
- Assigned reviewer.
- Review date.
- Whether veterinary review is required.
- Veterinary sign-off actor and timestamp when required.
- Publication actor and timestamp.
- Created/updated timestamps.

The current preview requires source confirmation, a review date, reviewer assignment and qualified veterinary sign-off where required. Implement these as server-side publication conditions, not frontend-only checkboxes. A reviewer qualification must be verified from trusted admin data and not a browser boolean.

**guide_review_events**

Record assignment, review decisions, required changes, veterinary sign-off and publication/unpublication events with actor and timestamp.

**saved_guides**

- User ID.
- Guide ID.
- Saved timestamp.
- Unique constraint on (user ID, guide ID).

Only published guides are visible in farmer knowledge pages. A user can only manage their own saved-guide rows.

### 3.7 Preferences, blocking and privacy requests

**user_preferences**

- User ID (unique).
- Theme (`light`, `dark`, `system`).
- Weight unit (`kg`, `g`).
- Daily reminder preference.
- Reminder time.
- Enquiry-reply preference.
- Phone-sharing preference (`ask`, `never`).
- Language (`en`, `lg`) if persisted here.
- Updated timestamp.

These are preferences, not proof that a reminder or message will be delivered. No SMS delivery is included.

**blocked_users**

- Blocker user ID.
- Blocked user ID.
- Created timestamp.
- Optional reason if the product later requires it.
- Unique constraint on blocker + blocked user.
- Check constraint preventing a user from blocking themselves.

A blocked-user relationship is private to the blocker. Do not expose a blocker's list to other users.

**data_requests**

- Request ID.
- Requesting user ID.
- Request kind (export/delete as supported by current admin preview).
- Status.
- Created, reviewed and completed timestamps.
- Reviewer/processor identity.
- Reason/decision and completion reference.
- Scope and verification state.

A data request must be tied to the authenticated requester. Admin processing requires a separate permission and audit event. Do not mark an export ready before the export is actually generated and authorized. Deletion must account for retention obligations, related records, audit requirements and backup expiry; do not implement cascade deletion blindly.

### 3.8 Admin, support access and audit tables

**admin_role_definitions / permissions**

Define roles and permissions in trusted backend configuration or controlled database tables. If permissions are stored in tables, protect writes so ordinary admins cannot alter the permission catalogue. Role names currently present are `owner`, `moderator`, `content_reviewer`.

**admin_memberships**

See identity section. Keep role assignment separate from farmer profile fields. Enforce one active role/membership model consistently; do not allow conflicting active assignments unless multi-role behavior is explicitly designed.

**admin_invitations**

- Invitation ID.
- Intended normalized identity.
- Role being offered.
- Token hash (never plaintext invitation token).
- Inviting admin.
- Created and expiry timestamps.
- Accepted/revoked timestamps.
- Status.
- Audit references.

Invitation acceptance must verify the intended identity and expiry, be single-use, and check that the inviter is authorized to grant that role.

**support_access_requests / support_access_grants / support_access_events**

Separate request, approval, grant, use and revocation. A request is not permission. If support access is approved at all:

- Scope to a specific farm/account and specific data categories.
- Default to read-only.
- Require a reason and authorized approver.
- Expire automatically.
- Permit immediate revocation.
- Log each protected resource access.
- Prevent use to bypass role administration or unrelated access rules.

Until the policy is approved, the feature must remain disabled.

**audit_events**

- Event ID.
- Actor user/admin/service identity.
- Effective role/permission context.
- Action code.
- Target type and ID.
- Outcome.
- Reason for sensitive admin action.
- Timestamp.
- Request/correlation ID.
- Safe before/after data or change summary where needed.
- Support-access grant reference when applicable.

Do not log passwords, session secrets, recovery tokens or unnecessary private message contents. Normal users and admins must not update/delete audit events through application APIs. Audit storage access must be restricted and monitored.

### 3.9 Idempotency and file metadata

**idempotency_records**

Use for retryable create operations (especially records and sales) where duplicate submission can occur. Store a key scoped to the authenticated user/client operation, request fingerprint, outcome/resource reference and expiry/retention policy. Reusing the same key with a different payload must be rejected.

**file_metadata**

Only create/enable when a real upload flow is approved. Store file ID, owner/farm, uploader, private/public classification, object key, verified media type, size, checksum, processing status and timestamps. Store bytes in protected object/file storage, not as public arbitrary paths in the database. Every download must be authorized.

---

## 4. Data ownership and relationship constraints

The following ownership rules apply regardless of database vendor:

| Data | Owner / authority | Who may read it |
| --- | --- | --- |
| Account credentials and sessions | Identity system / account | Account owner and tightly controlled auth operations |
| Farmer profile | User | User; public fields only where deliberately shared |
| Farm | Farm owner; approved members only if shared access is implemented | Owner and approved members |
| Houses, batches, records | Parent farm | Authorized farm users |
| Expenses and sales | Parent farm | Authorized farm users; no marketplace exposure |
| Private files | User/farm owner | Authorized farm users and narrowly scoped approved support access |
| Marketplace listing | Owning farm/user | Publicly visible listing fields only when active/published |
| Enquiry | Sender and listing owner/recipient | Sender and recipient; moderation only under approved policy |
| Blocked-user list | Blocking user | Blocking user only |
| Saved guides | User | User only |
| Published knowledge guide | BroilerOS content governance | All users |
| Draft/review guide | Content governance | Authorized reviewer/admins |
| Admin membership/invitation | BroilerOS governance | Authorized owner/admin workflows only |
| Support-access record | BroilerOS governance | Explicitly authorized admin roles |
| Audit events | BroilerOS governance | Narrowly authorized audit readers |

### 4.1 Composite relationship protection

Where a child references both a farm and a parent resource, the database must prevent mismatched references. For example:

- A batch's house must belong to the same farm as the batch.
- A record's batch must belong to the same farm as the record.
- An expense's optional batch must belong to its farm.
- A sale's batch must belong to its farm.
- A listing's owner farm must match the farm authorization checked for its creator.
- A moderation event's target must reference the relevant listing/report.

Use composite unique keys and composite foreign keys where supported, or equivalent constraints plus transactional validation. A simple foreign key to `batch_id` alone does not prove the batch belongs to the submitted `farm_id`.

### 4.2 Deletion and retention

Do not apply blanket cascading deletes to business records. Define lifecycle behavior:

- Disabling a user must revoke sessions and prevent new access.
- Farm deletion/archive behavior needs a product decision.
- Batch completion is not deletion.
- Financial and flock corrections should preserve history.
- Marketplace listing removal should preserve moderation/audit history.
- Data export/deletion requests need verified identity, scoped processing, audit and backup-retention behavior.
- Saved-guide rows may be deleted when the user unsaves a guide.
- Audit records follow a separately approved retention policy.

---

## 5. Authentication and account workflow

Authentication is the process of establishing the identity making a request. Authorization determines what that identity can do.

### 5.1 Registration / account creation

1. User submits the approved sign-up identifier and required registration data.
2. API validates the request schema and normalizes the identifier.
3. Authentication service creates the identity using the selected auth method.
4. Backend creates the BroilerOS account/profile relationship transactionally or through a reliable provisioning workflow.
5. Account starts in the approved status; do not grant admin membership.
6. If verification is required, the account remains limited until the identity method confirms it.
7. Session is issued securely after the required checks.
8. Audit/security event is recorded without storing credentials.

Supabase Auth email/password is selected as the identity provider. Farmers
self-register, verified email is required before private farm APIs, recovery is
email-only with generic responses, and successful password reset revokes
BroilerOS sessions. The adopted email-link target is 24 hours, but effective
local/hosted expiry remains unverified. Follow the [Phase 4 plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md)
for the complete callback and approval-gate requirements. Do not add SMS or
phone OTP.

### 5.2 Sign-in

1. PWA sends email/password over HTTPS to `POST /api/v1/auth/login`.
2. Fastify validates input and rate-limits the request.
3. Auth service calls Supabase Auth email/password and applies the approved account verification/status rules.
4. Backend stores Supabase provider credentials encrypted in the private
   session registry and sets only a random opaque identifier in the host-only
   HttpOnly, Secure, SameSite cookie.
5. Browser receives no access/refresh tokens in JSON; subsequent PWA requests send the cookie to Fastify.
6. Fastify resolves and verifies the session, then derives identity from the verified Supabase user.
7. Farmer workspace data is fetched only after farm/resource authorization succeeds.

Never accept `userId`, `role`, `farmId` or `isAdmin` in the sign-in response as a client-editable source of authority.

### 5.3 Sign-out, expiry and revocation

1. Revoke the current BroilerOS registry row first and durably queue encrypted
   provider credentials for revocation.
2. Attempt provider-session revocation with explicit local scope; report
   provider revocation separately from immediate BroilerOS denial.
3. Clear the opaque session cookie using matching attributes.
4. Clear private in-memory workspace state.
5. Clear any user-scoped local/offline data according to the offline policy.
6. Ensure another account on the same device cannot see the previous account's data.
7. Reject the old session on the next API call.

Revoke sessions after account disable, password recovery/change where policy requires, suspected compromise and admin privilege revocation.

### 5.4 Password/recovery workflow

- Supabase Auth owns password storage, hashing and verification. Do not add an
  application password hash or parallel password system.
- Recovery tokens must be random, single-use and time-limited; keep any
  callback credential server-side and follow the scanner-safe callback in the
  Phase 4 plan.
- Use generic responses that do not disclose whether an account exists.
- Rate-limit recovery and sign-in.
- Do not log passwords or recovery tokens.
- After a confirmed successful password reset, revoke BroilerOS sessions and
  require fresh sign-in. A definitive failed update preserves existing
  sessions; ambiguous outcomes and local-revocation failures must follow the
  approved fail-closed recovery path.
- The adopted verification-link target is 24 hours; inspect and test the
  effective local and hosted values across confirmation, recovery, email
  changes and invitations before claiming provider enforcement.

### 5.5 Admin authentication

- Admins use the same underlying account identity system, with a separate admin membership/permission context.
- No public registration path creates admin access.
- Admin invitation must be authorized, single-use, expiring and bound to the intended identity.
- Require stronger authentication for privileged admins; MFA should be required for production admin access if supported by the selected identity system.
- Resolve active admin role/permissions on the server; never trust frontend role state.
- Role changes and revocation must take effect promptly, including against existing sessions.

---

## 6. Authorization and admin permission workflow

### 6.1 Authorization evaluation order

Every protected API request follows this sequence:

```text
Incoming request
    |
    v
Validate request size, origin and schema
    |
    v
Authenticate session / identity
    |
    +-- No valid identity --> 401
    |
    v
Load current account status
    |
    +-- Disabled/suspended --> deny
    |
    v
Identify operation and target resource
    |
    v
Check role/permission for operation
    |
    +-- Not permitted --> 403 (or non-disclosing 404)
    |
    v
Check resource ownership / farm membership / visibility
    |
    +-- Not authorized for this resource --> deny
    |
    v
Apply business validation and database constraints
    |
    v
Execute transaction
    |
    v
Write required audit event
    |
    v
Return only permitted response fields
```

Do not skip the resource check just because a user has a general role. Do not skip permission checks because a URL is hidden in the frontend.

### 6.2 Proposed admin role model

The roles below are present in the frontend types, but the permission matrix is still a proposed policy and needs explicit approval. Until approved, deny uncertain capabilities.

| Permission area | Owner | Moderator | Content reviewer |
| --- | --- | --- | --- |
| Admin overview | Yes | Limited | Limited |
| System health | Yes | Limited | Limited |
| Farm metadata search | Yes | Limited, minimum necessary | No by default |
| Private farm records | No default access; only via separately approved support access | No | No |
| Support-access approval | Only if policy grants it; avoid self-approval | No by default | No |
| Marketplace report moderation | Yes | Yes | No |
| Listing removal/warning | Yes | Only if expressly approved | No |
| Knowledge guide drafting/review | Yes | No by default | Yes |
| Veterinary sign-off | Only if independently qualified and approved | No | Only if verified qualification and assigned |
| Guide publication | Yes, with review gates | No | Only if separately approved |
| Admin invitations and role grants | Yes, safeguards apply | No | No |
| Admin revocation | Yes, safeguards apply | No | No |
| Data-request processing | Yes, subject to policy | No by default | No |
| Audit access | Yes | Limited to own moderation events if approved | No by default |
| Security configuration | Restricted owner/deployment process | No | No |

The final policy must settle: whether more than one owner exists, how owner recovery works, whether moderator can suspend users, whether content reviewers can publish, who approves support access, and what audit data each role can see.

### 6.3 Admin invitation workflow

1. Authorized owner requests an invitation for a normalized identity and permitted role.
2. Backend verifies inviter permission and role-grant constraints.
3. Generate a cryptographically random, single-use invitation token.
4. Store only a token hash/reference, intended identity, role, inviter and expiry.
5. Deliver through a channel only after the channel is approved; do not assume SMS.
6. Invitee authenticates as the intended identity and accepts before expiry.
7. Backend rechecks invitation state and inviter/grant authority.
8. In a transaction, mark invitation accepted, create admin membership and append audit event.
9. Revoke invitation token and invalidate any previous invitation for the same grant if required.
10. Admin access becomes effective only after server-side membership resolution.

Prevent self-promotion, unauthorized owner grants and removal of the final active owner. Define a controlled break-glass recovery procedure outside ordinary farmer self-service.

### 6.4 Admin permission checks

Use explicit permissions (for example `marketplace.report.resolve`, `knowledge.guide.publish`, `admin.invite`, `audit.read`) rather than scattered role-name comparisons. Map each role to permissions in one reviewed policy module or protected permission catalogue.

Every admin API declares its required permission. Unknown role/permission means deny. Frontend route guards are for navigation only.

### 6.5 Support-access workflow

Support access is not ordinary admin membership and must not be a general “view any farm” permission.

- Keep disabled until approval of the policy.
- Request must identify the farm/account, reason and required scope.
- Requester and approver must be separated where feasible; no self-approval by default.
- Grant must be read-only by default and time-limited.
- Every resource read under the grant must be recorded.
- Expiry/revocation must immediately stop access.
- Farmer notice/consent rules must be decided before enabling.
- Support access cannot grant admin role-management permission.

---

## 7. Row-Level Security (RLS) design

### 7.1 What RLS must achieve

RLS provides a database-enforced row filter/check so that even if an application query forgets a tenant/farm filter, the database still denies or hides rows outside the caller's authorized scope.

RLS is not a substitute for:

- Authentication.
- Backend permission checks.
- Correct foreign keys.
- SQL injection prevention.
- Secure database credentials.
- Testing with the real application database role.

RLS policies must be designed around a trusted identity context. A browser must never be allowed to connect to the database using a privileged connection string.

### 7.2 Supabase PostgreSQL target

Enable PostgreSQL RLS on every exposed table containing user-, farm-, admin- or enquiry-specific information. Candidate protected tables include:

- `farmer_profiles`
- `farms`
- `farm_memberships` (if approved)
- `houses`
- `batches`
- `farm_records`
- `flock_ledger_events`
- `expenses`
- `sales`
- `marketplace_listings` (with separate public read projection/view)
- `marketplace_enquiries`
- `blocked_users`
- `user_preferences`
- `saved_guides`
- `data_requests`
- `file_metadata`
- admin and support-access tables under separate admin policies.

Published knowledge guides may be readable by authenticated/anonymous visitors according to the final product policy, while draft and review tables remain admin-protected.

### 7.3 Trusted identity context with Supabase

Supabase Auth email/password is the selected initial authentication method. Supabase Auth issues signed JWT access tokens. Supabase's Data API passes the authenticated identity into PostgreSQL, where RLS policies can use `auth.uid()` to obtain the caller's user UUID. The application must never supply a different user ID as the authority.

Example policy pattern for an owner-only farm model:

```sql
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "farm owners can read their farms"
ON public.farms
FOR SELECT
TO authenticated
USING ((select auth.uid()) = owner_user_id);

CREATE POLICY "users can create farms they own"
ON public.farms
FOR INSERT
TO authenticated
WITH CHECK ((select auth.uid()) = owner_user_id);

CREATE POLICY "farm owners can update their farms"
ON public.farms
FOR UPDATE
TO authenticated
USING ((select auth.uid()) = owner_user_id)
WITH CHECK ((select auth.uid()) = owner_user_id);
```

This is an illustrative owner-only policy, not a complete schema or a ready-to-run migration. The final schema must use the correct UUID column, schema and farm-membership model. Add DELETE only if farm deletion is an approved workflow.

Supabase-specific requirements:

1. Use the signed-in user's Supabase Auth identity; RLS policies should use `auth.uid()` and the `authenticated` database role for private farmer operations.
2. If public marketplace browsing is enabled, explicitly grant only the required read access to approved public listing projections and use RLS to expose only published listing rows.
3. Apply both PostgreSQL GRANT permissions and RLS policies. A policy does not itself grant table/API access; grants and RLS are separate controls.
4. Enable RLS on every table exposed through Supabase's Data API. A table with RLS enabled and no applicable policy should deny access by default.
5. Do not expose the `auth` schema or internal administrative schemas through the Data API.
6. Link application user/profile rows to `auth.users(id)` with a foreign key where appropriate. Do not attempt to create or edit Supabase-managed `auth.users` records with ordinary application table operations.
7. Never trust a user ID sent in a request body, query parameter or browser state. Derive identity from the verified Supabase session/JWT.
8. If the app uses a separate backend, that backend must verify Supabase JWTs correctly before trusting their claims. Do not decode a JWT and treat its contents as trusted without signature and claim validation.
9. Test policies using real authenticated user sessions and the `anon`/ `authenticated` API roles, not only as the SQL Editor's privileged database role.
10. Keep schema migrations and policy definitions in version-controlled migration files.

**Critical metadata rule:** never store an authorization role, farm ownership authority or permission in Supabase `user_metadata`. Supabase documents that users can update their own `user_metadata`. Security-sensitive claims may be placed in trusted `app_metadata` or generated by a controlled Custom Access Token Hook, but BroilerOS admin authorization should also have a server/database source of truth with revocation behavior. A stale JWT claim must not preserve revoked admin access indefinitely.

References:
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Auth user management](https://supabase.com/docs/guides/auth/managing-user-data)
- [Supabase securing the Data API](https://supabase.com/docs/guides/api/securing-your-api)
- [Supabase custom claims and RBAC](https://supabase.com/docs/guides/api/custom-claims-and-role-based-access-control-rbac)

### 7.4 Supabase API keys and privileged operations

- The browser/PWA may contain only the Supabase project URL and a publishable key. A publishable key identifies the project; it is not a substitute for RLS.
- Never place a Supabase secret key or legacy `service_role` key in frontend code, Vite environment variables that are bundled into the browser, public repository files, logs or user devices.
- Supabase secret/service-role access bypasses RLS. Keep it only in a trusted server-side environment such as a secured Edge Function or backend service, and use it only for operations that genuinely require elevated access.
- Prefer user-scoped Supabase requests that carry the user's JWT and are constrained by RLS for ordinary farmer operations.
- If a privileged server operation uses a secret key, perform explicit authentication, permission and resource-scope checks before using it. The key itself does not implement BroilerOS admin permissions.
- Do not use the service role as the normal database identity for all requests.
- Do not allow the admin dashboard to query every farmer's private data merely because it has an admin UI.

References:
- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase PostgreSQL roles](https://supabase.com/docs/guides/database/postgres/roles)

### 7.5 Child-table RLS

A child table such as `farm_records` must not trust a client-supplied `farm_id`. Its policy must establish that the row's farm is accessible to the current user and that the row's batch belongs to that same farm.

Conceptually:

```sql
-- Conceptual predicate only; helper and schema are not yet implemented.
USING (
  EXISTS (
    SELECT 1
    FROM farms f
    WHERE f.id = farm_records.farm_id
      AND f.owner_user_id =
          current_setting('app.user_id', true)::uuid
  )
)
```

Use matching `WITH CHECK` conditions for INSERT and UPDATE. Add composite foreign keys so a record cannot reference a batch from a different farm. Apply the same pattern to houses, batches, expenses, sales, ledger events and private files.

For complex policies, prefer reviewed helper functions with carefully restricted privileges over repeating fragile SQL. Test for recursive RLS policy behavior and privilege escalation.

### 7.6 Public marketplace access

Marketplace requires a different visibility model from private farm records.

- Public users may read only explicitly published/active listing fields.
- Public listing reads must not expose farm IDs if not needed, owner account IDs, private contact details, farm records, financial records or private files.
- Listing owners may manage their own listings subject to status rules.
- Enquiries are visible only to sender and intended listing owner/recipient, plus separately approved moderation access.
- A listing being public must never grant SELECT access to the farm row or its private child tables.

Prefer a restricted view/API projection or a dedicated public listing read model with only approved columns. Do not solve public marketplace reads by broadly granting access to the underlying farm tables.

### 7.7 Admin RLS

Admin tables require policies distinct from farmer ownership policies.

- Admin membership is resolved from trusted account identity and active membership state.
- Role/permission lookup must not be editable by the same ordinary application operation that consumes it.
- Admin APIs must check the required permission before querying sensitive admin data.
- RLS may provide a second boundary for admin-only tables.
- Farmer requests must not be able to set an “admin” database context.
- Do not make every admin a database superuser or RLS bypass role.
- If an administrative service role bypasses RLS for narrowly defined operations, isolate it from ordinary request handling, restrict its use, log every invocation and test it independently.
- A moderator should not inherit owner access merely because both are admins.
- Support-access grants must be evaluated separately from normal admin role permissions.

### 7.8 RLS policy inventory

Before production, maintain a policy inventory with at least these columns:

| Table / view | Classification | SELECT policy | INSERT policy | UPDATE policy | DELETE policy |
| --- | --- | --- | --- | --- | --- |
| users/accounts | Highly restricted identity | Self / auth service | Auth provisioning only | Approved account fields only | Controlled lifecycle |
| farmer_profiles | Private user data | Self | Self/provisioning | Self editable fields | Controlled lifecycle |
| farms | Private farm data | Owner / approved member | Authenticated owner only | Owner / approved member | Disabled until policy |
| houses | Private farm data | Parent farm access | Parent farm access | Parent farm access | Controlled lifecycle |
| batches | Private farm data | Parent farm access | Parent farm access | Parent farm access; ledger-derived fields protected | No routine delete |
| farm_records | Private farm data | Parent farm access | Author + parent farm access | Correction workflow only | No routine delete |
| flock_ledger_events | Highly sensitive operational history | Parent farm access | Trusted record/sale service | Append/reversal only | Deny |
| expenses | Private financial data | Parent farm access | Parent farm access | Correction policy | No routine delete |
| sales | Private financial data | Parent farm access | Parent farm access | Correction policy | No routine delete |
| marketplace_listings | Public projection + private owner data | Public published fields; owner full fields | Owner | Owner / moderation policy | Controlled removal |
| marketplace_enquiries | Private communication | Sender/recipient | Authorized sender | Limited read/status updates | Retention policy |
| marketplace_reports | Restricted moderation data | Authorized moderation | Eligible reporter | Moderation service | Deny |
| knowledge_guides | Public published / restricted drafts | Published public; drafts reviewers | Authorized content role | Workflow permissions | Controlled archival |
| saved_guides | Private user data | Own rows | Own rows | Not usually needed | Own rows |
| user_preferences | Private user data | Own row | Own row | Own editable fields | Controlled |
| blocked_users | Private user data | Blocker only | Blocker only | Usually no update | Blocker only |
| admin_memberships | Highly restricted | Authorized admin governance | Controlled invitation workflow | Owner-controlled grant/revoke | Deny direct deletion |
| admin_invitations | Highly restricted | Inviter/authorized owner | Owner permission | Controlled state transitions | Revoke/expire |
| support_access_* | Highly restricted | Authorized support governance | Request workflow | Approval/grant/revoke workflow | Deny |
| audit_events | Highly restricted append-only | Explicit audit permission | Trusted backend only | Deny | Deny |
| data_requests | Private user + admin workflow | Requester own; authorized processor | Requester own | Controlled processing workflow | Retention policy |
| file_metadata | Private/public classification | Authorized owner or published public projection | Authorized upload flow | Trusted processing only | Controlled deletion |

This is a minimum inventory. Every new table/view containing private data must be added before release.

### 7.9 RLS bypass and operational roles

For the selected Supabase PostgreSQL service:

- Use Supabase's built-in roles deliberately: `anon` for unauthenticated requests, `authenticated` for signed-in user requests, and `service_role` only for trusted elevated server-side operations.
- Never use the `postgres` database owner connection for ordinary application requests.
- The browser must never receive database passwords, direct PostgreSQL connection strings, secret keys or service-role credentials.
- Use a separate migration/deployment path for schema changes; normal application traffic must not have DDL or policy-management privileges.
- Keep backup and reporting access restricted; reporting must not become a way around row filters.
- Review views, functions, triggers and materialized views for privilege leakage.
- Carefully audit any `SECURITY DEFINER` function: fixed empty or safe `search_path`, fully schema-qualified objects, minimal EXECUTE grants, validated arguments and no caller-controlled SQL. Avoid placing privileged functions in exposed API schemas.
- Do not assume Storage objects inherit application-table policies: create and test separate policies on `storage.objects` for each bucket.
- Document emergency privileged access, approval and audit.

### 7.10 Mandatory RLS tests

Run tests using the same non-owner database role used by the application, not only as the migration/table owner.

1. User A can read their own farm.
2. User A cannot read User B's farm by ID.
3. User A cannot insert a record into User B's farm.
4. User A cannot change a row's farm ID to User B's farm.
5. A record cannot reference a batch belonging to another farm.
6. A house cannot be attached to a batch in a different farm.
7. A farmer cannot read another user's expenses, sales, records, files or exports.
8. A farmer cannot read admin membership, invitations, support access or audit rows.
9. A moderator cannot query owner-only admin data.
10. A content reviewer cannot read private financial data.
11. An enquiry sender cannot read another user's enquiries.
12. A public listing query exposes only approved public columns.
13. A public listing query cannot read the underlying private farm row.
14. A blocked-user row is visible only to the blocker.
15. A saved-guide row is visible only to its owner.
16. Missing/invalid identity context returns no protected rows and cannot write rows.
17. A reused pooled connection does not retain the previous request's user identity.
18. An application DB role cannot disable RLS, change policies or bypass row security.
19. Privileged support access works only for its exact approved scope and expiry.
20. All policies are tested for SELECT, INSERT, UPDATE and DELETE independently; do not assume SELECT success proves write safety.

RLS tests must be part of automated database integration tests and release gates.

---

## 8. Database transaction workflows

### 8.1 Create a farm

1. Authenticate the user.
2. Validate farm name and location fields.
3. Derive owner user ID from the authenticated identity.
4. Begin transaction and establish trusted DB identity context.
5. Insert farm.
6. Insert initial profile/farm relationship only as required by approved model.
7. Insert audit/security event if the operation is covered by the audit policy.
8. Commit.
9. Return only the newly authorized farm representation.

Do not accept owner ID from the client.

### 8.2 Create a house

1. Authenticate user.
2. Verify user can manage target farm.
3. Validate name and capacity.
4. Insert house with the authorized farm ID.
5. Enforce capacity constraints after capacity semantics are approved.
6. Commit and return the house.

### 8.3 Create a batch

1. Authenticate user and resolve authorized farm.
2. Verify target house belongs to that farm.
3. Validate placement date, name and positive whole placement count.
4. Check house's active-batch rule under transaction/locking.
5. Insert batch.
6. Insert opening placement ledger event.
7. Update or derive house active-batch relationship.
8. Write audit event where required.
9. Commit atomically.

The current preview uses a default 42-day target cycle when no target sale is entered. Do not treat that preview default as an approved biological or commercial rule. Confirm whether the default remains, becomes configurable or is removed.

### 8.4 Create a daily record

1. Authenticate user.
2. Validate record type, date, quantity, unit and type-specific fields.
3. Resolve farm and batch from authorized server-side relationships.
4. Check idempotency key to prevent duplicate retry.
5. Begin transaction and set trusted DB identity.
6. Insert farm record.
7. If the type changes flock count, create corresponding ledger event.
8. If the type is feed purchase and the approved workflow creates an expense, insert the expense in the same transaction.
9. Update any derived projection/balance atomically.
10. Insert audit/correction metadata as required.
11. Commit and return authoritative record plus updated read model.

Do not treat a record as synced until the server transaction commits. A failed transaction must not leave a partial expense or flock balance change.

### 8.5 Record correction

Do not overwrite historical flock/financial facts without trace.

1. Authenticate and authorize the record's farm.
2. Validate correction reason and permitted correction window/process.
3. Preserve original event.
4. Create reversal/correction event linked to original.
5. Apply corrected event in the same transaction.
6. Recalculate or update projections safely.
7. Write audit event.
8. Commit and return corrected state.

Correction policy, permissions and whether the original author may correct must be decided before this endpoint is enabled.

### 8.6 Create expense

1. Authenticate and authorize farm.
2. Validate category, date, amount, currency and description.
3. Verify optional batch belongs to farm.
4. Insert expense with actor derived from session.
5. Commit.
6. Return authoritative expense.

Use exact decimal/numeric storage for money. Do not accept calculated totals or author IDs from the browser.

### 8.7 Create sale

1. Authenticate and authorize farm/batch.
2. Validate quantity, price, currency, optional weight and weight basis.
3. Confirm batch has enough birds under a transaction/locking strategy if the sale reduces flock count.
4. Calculate revenue only using the approved pricing rule; do not blindly trust client revenue.
5. Insert sale and related flock ledger event atomically.
6. Update batch completion/projection if approved lifecycle conditions are met.
7. Audit and commit.

The current UI's payment state is a farmer-maintained record. No actual payment collection or confirmation is performed.

### 8.8 Create marketplace listing

1. Authenticate user.
2. Verify the farm is owned/accessible by user.
3. Validate public listing fields and price basis.
4. Insert listing with owner farm/creator derived from trusted context.
5. Set initial moderation/publication status according to an approved policy.
6. Return only the fields visible to the owner.

Do not allow the client to mark its listing as moderator-approved or published if moderation is required.

### 8.9 Create marketplace enquiry

1. Authenticate sender or apply the separately approved anonymous-buyer policy.
2. Verify listing is visible and accepts enquiries.
3. Derive recipient from listing ownership.
4. Validate message and any contact field.
5. Insert enquiry with sender/recipient and timestamp.
6. Make the row visible only to sender and intended recipient.
7. Return saved status; do not claim message delivery or notification delivery.

The anonymous-buyer policy, contact sharing and moderation access remain open decisions.

### 8.10 Admin moderation

1. Authenticate admin identity.
2. Load current active admin membership.
3. Check the exact moderation permission.
4. Validate report, target listing and decision.
5. Require a reason for sensitive decisions.
6. Begin transaction.
7. Update report/listing state through an allowed state transition.
8. Insert moderation event and audit event.
9. Commit.
10. Return a safe result.

A moderator cannot change their role or perform owner-only operations through this flow.

### 8.11 Knowledge guide publication

1. Authenticate admin/reviewer.
2. Check guide-review permission.
3. Load guide and current workflow state.
4. Verify source confirmation, review date and assigned reviewer.
5. Verify veterinary qualification/sign-off if required.
6. Check publication permission separately.
7. Transactionally change state and add review/publication event and audit.
8. Public knowledge query returns only published guides.

A frontend checkbox is not evidence of a qualified sign-off. Qualification must be verified from trusted records and reviewed policy.

### 8.12 Data export/deletion request

1. Authenticated user submits request for their own account/data.
2. Verify identity and request scope.
3. Store request with pending state and audit event.
4. Authorized processor reviews request under approved policy.
5. Generate export only from rows the requester is entitled to access.
6. For deletion, execute approved deletion/anonymization/retention workflow, not an unreviewed cascade.
7. Record processor, outcome and timestamps.
8. Expire download links and remove generated export according to retention policy.

---

## 9. Database/API boundary and frontend integration

Keep the existing frontend integration seams:

- `UserWorkspaceDataSource` in `src/data/workspace.ts`.
- `WorkspaceDataProvider` in `src/data/WorkspaceDataProvider.tsx`.
- `AdminDataSource` in `src/data/admin.ts`.
- `AdminDataProvider` in `src/data/AdminDataProvider.tsx`.

Expected flow:

```text
Existing React screen
    |
    v
Typed DataSource action
    |
    v
API adapter (DTO validation/mapping)
    |
    | HTTPS
    v
Backend route/controller
    |
    v
Authentication + permission + resource checks
    |
    v
Application/domain service
    |
    v
Transaction + data-access repository
    |
    v
PostgreSQL constraints + RLS (Supabase)
    |
    v
Authoritative result
    |
    v
API adapter maps DTO to existing UI model
    |
    v
Provider refreshes/reconciles screen state
```

Rules:

- No SQL in React components.
- No direct database SDK connection from the browser using privileged credentials.
- No client-side role or farm-owner authority.
- Do not mark a mutation successful until the backend confirms commit.
- Use typed API DTOs and Fastify JSON Schema/TypeBox runtime validation; TypeScript types disappear at runtime.
- Keep server errors safe and actionable without revealing SQL or internal stack traces.
- Distinguish validation, authentication, authorization, conflict and server errors.
- The current demo provider remains a preview adapter and must not be used as a live fallback after API failure.

---

### 9.1 Selected data-access implementation

**Decision:** use `@supabase/supabase-js` in the Fastify backend. Do not add an ORM or a second SQL query builder to the initial implementation. The PWA uses the opaque-cookie BFF session described in [Backend Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md); it never sends a Supabase access token directly.

Request flow for ordinary farmer data:

1. The PWA sends an HTTPS request to Fastify with its HttpOnly session cookie and, for state-changing requests, the required CSRF token/header.
2. A Fastify authentication hook hashes the opaque cookie identifier and
   resolves the matching active BroilerOS registry row. It validates account
   status and the provider JWT; provider credentials remain encrypted in the
   private server-side registry. It does not trust `getSession().user` alone.
3. After session verification, the hook creates or supplies a request-scoped Supabase client configured with that user's verified access token. Do not share a mutable Authorization header/client between concurrent users.
4. Route handler validates the request with its TypeBox/JSON Schema.
5. Service derives the actor from the verified request identity, checks the requested operation and farm/resource permissions, then calls a domain repository.
6. Repository performs typed Supabase queries using the request-scoped client. PostgreSQL RLS evaluates the signed-in identity using `auth.uid()`; database grants and constraints also apply.
7. Service maps the authoritative result to a safe API DTO. It does not expose internal database rows indiscriminately.

**Privileged operations:** a separate server-only client may use a Supabase secret/service-role key only for narrowly approved operations that cannot safely run with the caller's JWT. Its module must not be imported by ordinary farmer repositories. Each call must perform explicit authorization and resource checks before privilege elevation, and write an audit event when the operation is sensitive. The service-role key bypasses RLS; it is not a substitute for application permissions.

**Atomic operations:** Supabase JS requests do not form a shared multi-query transaction. Operations that must commit or fail as a unit must be implemented as reviewed PostgreSQL functions invoked through RPC (or another explicitly approved transactional server-side path). Examples include flock ledger plus batch balance changes and financial record plus audit event. Prefer `SECURITY INVOKER`. Any `SECURITY DEFINER` function needs a fixed safe `search_path`, minimal EXECUTE grants, internal actor/permission checks and dedicated security tests.

**Types and validation:** generate database TypeScript types from the local Supabase schema with the CLI and commit the generated file. Use those types in repository modules. TypeBox/JSON Schema validates external HTTP input at runtime; generated TypeScript types alone do not validate incoming data or authorize access.

**Repository boundary:** Fastify routes call services; services call domain-specific repositories; only repositories access the Supabase client. Do not query Supabase from React components or providers. Do not silently fall back to demo data when a live API request fails.

### 9.2 Selected migration tooling and workflow

Use the **Supabase CLI** as the only initial database migration tool.

- Keep project configuration in `supabase/config.toml`.
- Keep ordered, timestamped SQL migrations in `supabase/migrations/`.
- Use the Supabase CLI local development stack for schema development and automated database tests.
- Run `npm run db:test` to execute local pgTAP database contract tests.
- Use `supabase/seed.sql` only for deterministic local/test fixtures. Never put production farmer data, production admin identities, passwords or secrets in seed files.
- Create a migration for each coherent change. Include grants, RLS policies, indexes, constraints, functions and triggers in reviewed migrations, not manual production dashboard edits.
- Before merge, reset a clean local database, apply the full migration history, test an upgrade from the prior migration state, run database linting and execute RLS/authorization tests (pgTAP or equivalent).
- Regenerate and commit TypeScript database types after schema changes; CI should detect drift between migrations and generated types.
- Apply hosted migrations only through a protected, reviewed deployment step using Supabase CLI (for example, `supabase db push` with the current supported CLI workflow). Keep the migration credential outside Render runtime and browser environments.
- Do not edit migrations that have already been applied to a shared/production environment. Correct mistakes with a new forward migration. For risky changes use expand/migrate/contract and a deliberate backfill plan.
- Keep a documented backup/restore checkpoint before high-risk production migrations. Destructive changes require explicit review and a tested recovery plan.

No Prisma, Drizzle, TypeORM, Kysely, node-postgres pool or separate migration framework is approved for the initial implementation. Reconsider only if concrete transaction/query needs cannot be met safely by Supabase JS plus PostgreSQL functions/RPC.

---

## 10. API operation map

These are proposed logical operations based on existing data-source actions, not existing routes. Exact paths and HTTP verbs are set during API design.

| Domain | Operation | Authentication | Authorization |
| --- | --- | --- | --- |
| Auth | register/sign-in/sign-out/session/recovery | Public or session as appropriate | Identity workflow |
| Workspace | load snapshot | Required | Current user's authorized farm |
| Profile | update profile | Required | Self only |
| Preferences | update preferences | Required | Self only |
| Farms | create/read/update farm | Required | Owner / approved member |
| Houses | create/update/list houses | Required | Parent farm access |
| Batches | create/read/update/complete | Required | Parent farm access and state rules |
| Records | create/list/read/retry/correct | Required | Parent farm access; correction permission |
| Expenses | create/list/read/correct | Required | Parent farm access |
| Sales | create/list/read/correct | Required | Parent farm access |
| Marketplace | browse published listings | Public/auth according to policy | Published fields only |
| Marketplace | create/update/pause listing | Required | Owning farm |
| Enquiries | create/list/read | Required unless anonymous policy approved | Sender or recipient |
| Knowledge | list/read published guides | Public/auth per policy | Published only |
| Knowledge | draft/review/publish | Required admin | Explicit content permission |
| Saved guides | save/list/remove | Required | Self only |
| Blocking | block/unblock/list | Required | Self only |
| Admin | overview/health/farm search | Required admin | Exact permission per operation |
| Admin | moderation | Required admin | Moderation permission |
| Admin | invite/revoke admin | Required admin | Owner-only grant/revoke policy |
| Admin | audit/data requests | Required admin | Exact audit/privacy permission |
| Support | request/grant/use/revoke | Required admin | Separate support-access policy |

---

## 11. Database integrity, validation and indexing

### 11.1 Required integrity controls

- Primary key on every entity.
- Foreign keys for all parent-child relationships.
- Unique normalized sign-in identifier where applicable.
- Unique user/guide pair for saved guides.
- Unique blocker/blocked-user pair.
- Check constraints for positive capacities/quantities and valid states where the business rule is approved.
- Composite constraints for same-farm parent relationships.
- Transactions for multi-table operations.
- Idempotency for retryable creates.
- Decimal/numeric types for money and measured values with agreed precision.
- Explicit currency and unit codes.
- Server-generated created/updated timestamps and actor identity.
- Controlled state transitions for batches, listings, reports, guides, invitations and data requests.

Do not encode unapproved poultry thresholds or accounting assumptions as database check constraints.

### 11.2 Indexes to evaluate

Add indexes based on actual query plans and measured usage, including:

- Normalized sign-in identifier.
- Farm owner ID.
- Farm ID on houses, batches, records, expenses, sales and listings.
- Batch ID and event date on records/ledger.
- Farm ID + date for record/financial history.
- Listing status + availability date for public marketplace browsing.
- Listing ID + created timestamp for enquiries/reports.
- User ID for preferences, saved guides, blocked users and sessions.
- Admin membership user ID + status.
- Audit event timestamp + actor + target.
- Data request user ID + status.

Avoid indexing every column. Review query plans and write overhead.

### 11.3 Date/time and locale

- Store event timestamps in UTC where a time-of-day is meaningful.
- Store date-only business values as dates, not arbitrary midnight timestamps.
- Define the application timezone policy (Uganda users commonly expect East Africa time); do not rely on server-local timezone.
- Store language-neutral codes; translate labels in English/Luganda at the UI boundary.
- Normalize phone numbers only after deciding supported input formats and validation.
- Store currency code explicitly; UI currently displays UGX.

---

## 12. Security and database operations

### 12.1 Database credentials

Use separate identities:

- Migration identity: controlled deployment only.
- Application identity: minimum runtime permissions; no schema administration.
- Backup identity: backup-only.
- Reporting identity: read-only, limited reporting access.

Never run the application as database superuser or table owner. Keep credentials out of source control, frontend builds and browser code. Restrict database network access and use encrypted connections where supported.

### 12.2 SQL injection

- Use parameterized queries or safe ORM operations for every value.
- Allowlist dynamic identifiers and sort direction.
- Never accept arbitrary SQL fragments from clients.
- Review raw SQL and ORM raw-query APIs.
- Test injection-shaped input in search, filter, sort and write endpoints.
- Keep database errors and SQL out of public API responses.

### 12.3 Backup and restore

- Encrypt backups at rest and in transit where supported.
- Restrict backup credentials separately from runtime.
- Define backup frequency, retention and recovery objectives before real farm data is onboarded.
- Monitor backup success.
- Perform a restore rehearsal in an isolated environment.
- Verify restored data integrity and RLS behavior.
- Ensure restored environments cannot accidentally trigger production actions.

### 12.4 PWA private data

- Do not cache private authenticated API responses in the public/static service-worker cache.
- Clear user-specific memory and local data on sign-out/account switch.
- Do not store long-lived session secrets in localStorage.
- If offline capture is later approved, define encryption, conflict handling, idempotency and device-loss behavior before enabling it.

---

## 13. Migration and implementation workflow

The data-access client and migration tooling are selected. Do not write production domain migrations until the data dictionary, farm ownership model, admin permission matrix and high-risk business rules are approved. The CLI workflow and local test setup can be scaffolded before those domain decisions are complete.

### Phase 1 — Verify requirements

- Re-read current farmer/admin types and pages.
- Map every field and action to this document.
- Mark preview-only, derived, user-entered and server-controlled fields.
- Confirm which workflows are truly in the first release.
- Record unresolved business rules.

**Exit:** approved data dictionary and no unexplained UI field.

### Phase 2 — Architecture decisions

- Select database engine and hosting.
- Implement the selected Fastify backend and `@supabase/supabase-js` request-scoped data-access pattern.
- Select authentication/session model.
- Decide whether PostgreSQL RLS is the chosen enforcement mechanism.
- Decide owner-only vs shared-farm access.
- Approve admin permission matrix and support-access policy.
- Define currency/units, date policy and retention requirements.

**Exit:** architecture decision records are committed; no vendor assumptions remain.

### Phase 3 — Schema and migrations

- Draw final ERD.
- Define tables, columns, nullability, types, constraints and indexes.
- Use Supabase CLI migrations with forward-fix and expand/migrate/contract rules.
- Define the protected hosted migration deployment and backup checkpoint.
- Create migration role and application role.
- Add RLS and policy inventory if supported.
- Seed only controlled role/permission definitions; never seed production admin passwords.
- Run migrations against an empty test database and a representative upgrade database.

**Exit:** repeatable migrations and schema review pass.

### Phase 4 — Identity and authorization foundation

- Implement account/session lifecycle.
- Implement admin membership and permission checks.
- Implement farm resource scoping.
- Implement RLS trusted identity context if supported.
- Test cross-user access and connection pooling.
- Add audit foundation.

**Exit:** authentication, authorization and RLS tests pass before business data APIs are opened.

### Phase 5 — Core farm data

- Farms and houses.
- Batches and placement.
- Daily records and flock ledger.
- Expenses and sales.
- Dashboard/farm/records/money read models.
- Transaction, correction and idempotency tests.

**Exit:** farmer workflows persist correctly and cross-farm access is denied.

### Phase 6 — Secondary domains

- Profile and preferences.
- Knowledge and saved guides.
- Marketplace listings and enquiries.
- Blocking.
- Admin moderation, invitations, audit and data requests.
- Private file storage only when upload workflow is approved.

**Exit:** each domain's access matrix and tests pass.

### Phase 7 — Production readiness

- Backup/restore rehearsal.
- PWA cache and account-switch tests.
- Monitoring and incident procedure.
- Dependency/security review.
- Independent review of RLS and admin permission policies.
- Controlled pilot approval.

**Exit:** all security release blockers in `SECURITY_ARCHITECTURE.md` are resolved or explicitly accepted by the project owner.

---

## 14. Required database test matrix

| Test | Expected result |
| --- | --- |
| User A requests own farm | Allowed |
| User A requests User B farm ID | Denied / non-disclosing not found |
| User A inserts a record with User B farm ID | Denied |
| User A changes existing record farm ID to User B | Denied |
| Record references a batch in another farm | Database rejects |
| Batch references a house in another farm | Database rejects |
| Farmer sends `role=owner` in profile update | Rejected/ignored; no privilege change |
| Farmer calls admin endpoint | Denied |
| Moderator calls owner-only invitation endpoint | Denied |
| Reviewer reads private farm finance | Denied |
| Revoked admin uses old session | Denied |
| Support grant expires | Access denied immediately after expiry |
| SQL injection payload in search | Treated as literal data; no query structure change |
| Invalid dynamic sort column | Rejected |
| Duplicate idempotency key and same request | Same outcome/resource; no duplicate |
| Duplicate idempotency key with different request | Rejected |
| Record write fails after ledger insert attempt | Entire transaction rolls back |
| Concurrent sales exceed available birds | At most valid transaction succeeds; balance never negative |
| User A requests User B export | Denied |
| Public listing endpoint | Only approved listing fields returned |
| Public listing endpoint queries private farm fields | Denied |
| User A queries User B saved guides/preferences/blocks | Denied |
| Application DB role attempts to disable RLS | Denied |
| Pooled DB connection reused for another user | No identity leakage |
| Logout then account switch on same device | Previous private data not visible |

---

## 15. Decisions that must be made before final schema/migrations

These items are intentionally unresolved. Do not guess them.

### Identity and authentication
1. Sign-in identifier: email, phone, username or a combination?
2. Is account verification required? Through which approved channel?
3. Password authentication or external identity provider?
4. Password recovery method and operational cost?
5. Session lifetime and device/session management policy?
6. Admin MFA mechanism and recovery procedure?

### Farm and flock data
7. Can one user own multiple farms?
8. Can one farm have multiple users? If yes, what are membership roles and permissions?
9. Is a house allowed only one active batch at a time?
10. Exact batch completion and reopening rules?
11. What event types change bird count, and how are corrections represented?
12. How are sales allocated to batches and how do they affect remaining birds?
13. Which batch metrics are stored projections versus calculated from events?
14. Are farm-level expenses allowed without a batch?
15. What are the approved units and precision for feed, water, weight and bird counts?
16. Which financial fields are entered by farmer versus calculated by server?
17. What are the correction and deletion rules for financial records?

### Marketplace and knowledge
18. Can buyers browse without accounts or must they sign in?
19. Are enquiries restricted to authenticated buyers?
20. Which seller contact fields are public, private or shared only after consent?
21. Are listings published immediately or moderated first?
22. Who can warn, suspend or block marketplace users?
23. What is the listing/report retention policy?
24. Who supplies knowledge content and what source/veterinary review is required?

### Admin and privacy
25. Final owner/moderator/content-reviewer permission matrix?
26. Can there be multiple owners, and how is ownership transferred/recovered?
27. Who can approve support access, and is farmer consent/notice required?
28. Which data can support staff view, for how long and with what audit detail?
29. Who can process export/deletion requests?
30. What are audit retention and data deletion requirements?

### Platform and operations
31. Selected: the PWA calls the Fastify API; Fastify uses request-scoped `@supabase/supabase-js` clients carrying the verified user's JWT for normal operations.
32. Supabase Auth email/password is selected; farmer verification, email-only recovery, post-success reset revocation, and 90/180-day session lifetimes are adopted. Effective email expiry, reset failure recovery, runtime-role proof, and other Phase 4 approval gates remain open; see the [Phase 4 plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md).
33. Selected: Supabase CLI SQL migrations in `supabase/migrations/`, local CLI development, generated database types and protected hosted migration deployment. CI details remain to be implemented.
34. PWA offline behavior and local data retention?
35. Backup frequency, retention and recovery objectives for the selected Supabase plan?
36. Uganda-specific privacy/legal review and operational notification requirements?
37. Which notification channels (in-app, email or web push) are approved for a later phase, and what delivery/retry policy applies? SMS is excluded for now.

Until these are decided, use restrictive defaults: deny access, keep the feature disabled, or leave the field out of the live workflow. Do not add permissive defaults to make implementation easier.

---

## 16. Definition of database readiness

The database foundation is ready for a controlled pilot only when:

- The final schema maps to every enabled screen/data-source operation.
- Every table has a documented owner, classification and access policy.
- Identity and session lifecycle are implemented.
- Farmer and admin authorization are enforced server-side.
- Supabase PostgreSQL RLS is enabled and tested on every exposed private table; grants and policies are reviewed together.
- Browser code contains no Supabase secret/service-role key or direct database credential; privileged keys are server-side only.
- Foreign keys and composite relationships prevent cross-farm references.
- SQL queries are parameterized and raw-query paths reviewed.
- Flock and financial writes are transactional and correction rules are defined.
- Public marketplace projections do not leak private farm data.
- Admin roles, invitations, revocation and audit are implemented.
- Backups are protected and restoration has been tested.
- Automated tests prove cross-user isolation, role boundaries, RLS behavior, injection resistance and transaction integrity.
- No unresolved high-risk security blocker remains.

**Core rule:** every database read and write must be attributable to a verified identity, authorized for the target resource, constrained by database integrity rules, and tested against attempts to cross user, farm or admin boundaries.

## Adopted account lifecycle requirements — 2026-12-08

The following account lifecycle policies are approved. They are requirements for the future Supabase Auth and PostgreSQL integration; no schema, trigger, RLS policy or Auth configuration is claimed to be implemented.

- Farmers may self-register without an invitation.
- Administrator accounts are invitation-only. A public registration request must never be able to set an administrator role. Trusted server-side invitation and role-granting workflows are required.
- Email verification is mandatory before private farm functionality. Unverified users may access public information but cannot create farms or access private farm records.
- The adopted verification-link target is 24 hours. The effective local and hosted Supabase expiry remains unknown until inspected and tested; do not claim provider enforcement until confirmation, recovery, email-change, and invitation behavior is verified.
- Successful verification automatically establishes the persistent server-managed Fastify BFF session.
- Password recovery uses email only; SMS is excluded. A successful password reset revokes existing sessions.
- Changing an email address requires verification of the new address.
- Email verification proves mailbox control, not user identity or farm ownership.

The unverified-user restriction must be enforced by the backend and appropriate database authorization/RLS boundaries. Do not rely on frontend route visibility or client-supplied verification flags. Detailed request flow and acceptance tests are maintained in [Backend Folder Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md).



---

## 10. Approved product decision: multiple farms per farmer account

**Decision recorded:** A single farmer account can own and operate multiple farms.

This changes the farm ownership model from an assumed single farm per user to a one-to-many relationship:

```text
auth.users / application users
  |
  | one user owns many farms
  +---- farms (owner_user_id)
          |-- houses
          |-- batches
          |     |-- farm_records
          |     |-- flock_ledger_events
          |     |-- sales
          |-- expenses
          |-- marketplace_listings
```

### Initial access policy

- Each farm has one owning user for the initial release.
- The owner can access all farm-scoped records belonging to that farm.
- One owner may access all farms they own, but each workspace request and mutation is scoped to one explicitly selected farm.
- Shared access by employees, family members, farm managers or other accounts is **not** approved. Do not enable farm membership invitations or collaborator permissions in the first implementation.
- The logical model may be extended later with a farm-membership relation, but RLS and application authorization must remain owner-only until that later decision is approved.

### Database requirements

1. Farms have a non-null owner reference to the authenticated application user / Supabase Auth user.
2. Add an index supporting farm lookup by owner.
3. Every farm-owned table must have a farm scope, either directly or through a parent with composite relationship constraints.
4. Child records must not be attachable to a house, batch or listing belonging to a different farm.
5. RLS must allow an authenticated user to access only farms they own and child records whose farm owner is that user.
6. A farm ID from the client is a selector, not proof of authorization. Verify ownership in both service logic and RLS.
7. The farmer workspace read model must be built for one selected farm at a time. Account-wide farm listing is a separate query.
8. Account-level preferences/profile remain user-scoped; farm name, location, houses and production/financial data remain farm-scoped.
9. Do not cascade-delete farm financial/production history. Archive/delete lifecycle remains a separate product decision.

### API and frontend consequences

The existing `UserWorkspaceSnapshot` has a singular `farm` property and current mutations omit farm IDs. Before live provider integration:

- Add a farm list operation.
- Add a farm creation operation for onboarding and subsequent farm creation.
- Add explicit selected-farm context and farm switching.
- Load the workspace snapshot for the selected farm.
- Include farm scope in all farm-scoped mutation commands or provide an explicit typed context that the live adapter passes to the API.
- Keep the server as the authority for owner checks; never trust a selected ID without authorization.
- Test that selecting Farm A never displays or mutates Farm B's data, and that a user cannot access a farm owned by another account.

Suggested API routes for design purposes (not implemented):
- `GET /api/v1/farms` — list farms owned by the authenticated user.
- `POST /api/v1/farms` — create a farm owned by the authenticated user.
- `GET /api/v1/farms/:farmId/houses` and `POST /api/v1/farms/:farmId/houses` — list/create houses under an authorized farm.
- `GET /api/v1/farmer/workspace?farmId=...` — load one selected farm's workspace after ownership validation.

### Settled farm and house setup requirements

See [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md).

- Farm name is required (2–80 characters); duplicate names are allowed for the same owner because the farm ID is authoritative.
- District/city is required and selected from the maintained UBOS administrative-unit dataset. Sub-county/division/town council, parish/ward and village/cell are optional cascading references. Region/sub-region are derived.
- Farm description is optional (maximum 500 characters). Account phone is not duplicated as a farm contact field.
- Farm creation and house creation are separate transactions. A farm may start with zero houses.
- House name is required (1–40 characters), unique within a farm after trim/case normalization. Planned bird capacity is optional and, when supplied, must be a positive integer.
- Planned capacity is informational in the first release; do not enforce an unvalidated stocking-density rule.
- Farm and house create operations need safe retry/idempotency behavior and owner-scoped RLS.

### Settled farm, house and batch lifecycle requirements

See [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md).

- Farms are archived/restored, not hard-deleted. Archive is blocked while any active batch exists; active listings are paused. Operational history is retained.
- Ownership transfer and shared farm membership are not supported in the first release.
- Active farm selection is device/browser-local convenience state. Server authorization validates ownership and active status on every request; a new device with multiple farms shows a picker.
- Houses support owner-authorized rename and planned-capacity updates. Houses are archived rather than deleted/merged; archive is blocked while an active batch exists.
- One active batch per house is a confirmed domain rule. Enforce with a PostgreSQL partial unique index or equivalent concurrency-safe constraint, not service validation alone.
- A new batch requires a non-archived house with no active batch. Batch completion is explicit; passing the target-sale date does not automatically complete it.
- Completed batch history is retained; reopening is not a normal farmer action.
- First-batch setup remains optional after farm creation and is offered from the checklist/dashboard when a house exists.

### Decisions still separate

- Whether an account-wide multi-farm dashboard is needed.
- Permanent deletion and legally required data-retention/erasure workflows.
- Future shared memberships, ownership transfer or house merging.
- Any hard stocking-density/capacity rules, pending qualified poultry-domain validation.


---

## 13. Migration tooling and operational workflow

The executable migration workflow is specified in [Phase 3 — Supabase CLI and Migration Workflow](./PHASE_3_SUPABASE_CLI_AND_MIGRATIONS.md). The following rules govern all future schema work:

- Supabase CLI is pinned at the repository root; use the documented npm scripts rather than an unpinned global CLI.
- The shared configuration is supabase/config.jsonc. It identifies the local project only and must not contain a hosted project reference, database password, access token, service-role key or other secret.
- All application schema changes are committed as ordered SQL files in supabase/migrations/.
- A migration is immutable after it has been applied to a shared environment. Correct mistakes with a new forward migration; do not rewrite shared history.
- Before a migration is accepted, apply the full migration history to a clean local database and run database lint/tests.
- The CLI migration history table is system-managed. Do not edit it manually; use migration repair only for a reviewed, documented recovery case.
- Local reset is destructive to local data. Remote reset is not part of the normal workflow and must never be used against production.
- Remote migration deployment requires an explicitly identified environment, a reviewed dry run, an approved backup/recovery plan, and a deliberate operator action.
- Development/staging and production use separate Supabase projects and credentials. Do not store local link state or credentials in Git.
- Do not create application tables, seed data, RLS policies or SQL tests until the corresponding domain and authorization design has been reviewed.

At the current Phase 3 setup point, the repository has no application migration and no seed data. This is intentional; schema implementation begins in the later identity and farm-ownership phases.

### Current local verification — 2026-12-08

The local Supabase project is `broileros-local`, with its database on port 55322 and API on 55321. Configuration validation passes; an explicitly approved local reset completed, and `db:lint` connected to `127.0.0.1:55322` with no schema errors. No application migration, seed file or application relation was added. Vector's Docker log source repeatedly failed to reach the Docker API over IPv6 port 2375 (`Network unreachable`); centralized local container-log ingestion is unavailable, but this does not block PostgreSQL or migration work. `db:stop` returned success but removed BroilerOS containers and its network; the three volumes remained. The stack was recreated with authorization using those volumes; subsequent startup, status and lint checks passed. Future local resets remain destructive and require explicit user approval.
