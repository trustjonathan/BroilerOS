# BroilerOS Security Architecture

**Status:** Security requirements and design baseline — proposed controls, not implemented controls  
**Repository:** `trustjonathan/BroilerOS`  
**Last reviewed:** 2026-12-08  
**Related documents:** [Backend Roadmap](./BACKEND_ROADMAP.md) · [Database Workflow](./DATABASE_WORKFLOW.md)  
**Scope:** Supabase PostgreSQL, RLS, authentication integration, authorization, admin operations, PWA data handling and production operations.

> This document defines the security properties the backend must satisfy. The repository has local backend foundations and local migrations, but no production Supabase schema, RLS policies or authentication flow is asserted to be deployed. The frontend remains a preview using demo data providers. No SQL injection vulnerability is asserted in the current application because no application database/query layer has been implemented yet.

---

## 1. Security objectives and non-negotiable rules

### Selected deployment and identity baseline

- Supabase Auth email/password is the initial sign-in method and owns password handling. Farmer verification, email-only recovery, and 90/180-day BroilerOS session policy are adopted; inspect the effective email expiry and approve the remaining Phase 4 gates before launch.
- The backend will use TypeScript on Node.js with Fastify and run on Render, deploying from the BroilerOS GitHub repository. Use HTTPS, protected deployment branches, reviewed changes, health checks and a rollback procedure.
- Validate every request at runtime with Fastify route schemas (JSON Schema/TypeBox); TypeScript compile-time types are not a security boundary. Never accept user-supplied schemas for compilation.
- Store Supabase secret/service-role keys, database credentials and all other secrets only in Render's protected environment configuration or an approved secret manager. Never commit secrets or put them in frontend-exposed `VITE_*` variables.
- The backend must verify Supabase access tokens and enforce application permissions. RLS remains an independent database boundary.
- Notification event eligibility, recipient authorization, content selection, deduplication and delivery initiation must be decided server-side. Browser code is not an authority for sending notifications or selecting recipients. Delivery channels are not yet approved; SMS is excluded from the initial scope.

BroilerOS will use Supabase PostgreSQL. Supabase RLS policies and PostgreSQL grants must be treated as core authorization boundaries, not optional hardening. Any Supabase secret/service-role key bypasses RLS and must remain in trusted server-side code only. Never place it in the React/Vite client bundle. Supabase Auth email/password is the selected initial sign-in method. The backend deployment target is Render, deployed from GitHub. Notification authorization and triggering must be enforced by trusted server-side logic; SMS is out of scope.

BroilerOS will store commercially sensitive farm information, including flock records, expenses, sales, farm locations, user contact details and marketplace enquiries. A compromise could expose private farm operations, enable fraud, corrupt production records or give an attacker administrative control.

The implementation must satisfy these objectives:

1. A user can access only their own data and any farm data explicitly shared with them under an approved membership model.
2. An ordinary farmer cannot access admin functions by changing a URL, request body, browser state or API call.
3. Admin access is granted deliberately, with limited permissions and a traceable grant/revocation history.
4. Database queries cannot be altered by untrusted input.
5. Secrets, passwords and session credentials are never exposed to browser code, source control, logs or unauthorized operators.
6. Sensitive changes are validated and committed atomically; important actions are auditable.
7. Private farmer/admin data is not accidentally exposed through PWA caches, public file URLs, error messages or logs.
8. Backups are protected and can be restored.
9. Security controls are tested at the API and data layers, not only through the visible interface.
10. Features that do not yet meet these requirements remain unavailable in live mode.

### Implementation status terminology

- **Verified current state:** directly observed in the repository.
- **Required control:** must be implemented before the related capability is enabled for real users.
- **Proposed policy:** a design recommendation that still needs product-owner approval where noted.
- **Not implemented:** must not be described as an existing security feature.

---

## 2. Verified current security posture

The following describes the repository as reviewed on 2026-12-08:

| Area | Verified state | Security implication |
| --- | --- | --- |
| Backend/API | No production backend implementation was found in the reviewed repository | Server-side controls still need to be designed and built |
| Database/query layer | No application database or SQL query layer was found | There is no verified current SQL injection issue; SQL safety is a future implementation requirement |
| Farmer data | Demo data source and provider are present | In-memory preview behavior is not durable storage or account isolation |
| Admin routing | `src/App.tsx` routes admin paths into the admin provider/shell without a production authentication/authorization boundary | This preview route structure must not be treated as production access control |
| Admin roles | `src/data/admin.ts` defines `owner`, `moderator` and `content_reviewer` role concepts | Role names exist in frontend types; a backend permission policy is not yet implemented |
| Admin actions | Admin preview includes moderation, support-access, audit, invitations and data-request concepts | These are UI flows, not verified secure operational capabilities |
| PWA | Vite PWA registration and auto-update configuration exist | Private-data caching and logout/account-switch cleanup rules still need implementation and tests |
| Authentication | No production identity/session implementation was found | No user or admin identity should be assumed authenticated |

**Important:** frontend route guards may improve navigation and user experience, but they do not protect an API or database. Every security decision must be enforced by trusted server-side code.

---

## 3. Security architecture and trust boundaries

The backend should follow this request path:

```text
Browser / installed PWA
        |
        | HTTPS only
        v
API boundary
  - request size and rate limits
  - CORS policy
  - schema validation
        |
        v
Authentication
  - verify session/token
  - load current account status
        |
        v
Authorization
  - farmer/farm ownership or membership
  - admin permission check
  - resource-level access check
        |
        v
Application services
  - approved business rules
  - state-transition validation
  - transaction boundaries
        |
        v
Data-access layer
  - parameterized queries
  - scoped repositories
  - database constraints
        |
        v
Database with least-privilege credentials
```

Supporting services must have explicit boundaries:

- Private file storage is accessed through authorized server operations or short-lived, scoped access links.
- Background jobs use dedicated service identities and only the permissions needed for their task.
- Audit records are written by trusted backend code and cannot be edited by ordinary application users.
- Monitoring and logs receive sanitized operational metadata, not passwords, session secrets or unnecessary farm records.

Do not allow browser code to connect directly to the production database.

### Selected Supabase data-access controls
See [Backend Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md) for the full folder map, opaque-cookie BFF session lifecycle, CSRF design, Fastify plugin order and end-to-end request sequence.


BroilerOS uses a Backend-for-Frontend (BFF) session pattern. The PWA calls Fastify using a server-managed HttpOnly session cookie; it does not receive Supabase access/refresh tokens and does not issue application data queries directly to Supabase.

- Fastify hashes the opaque browser cookie and resolves the matching active row in the private BroilerOS session registry. Supabase provider tokens are encrypted server-side; the registry, not a token-bearing cookie adapter, controls application session validity. Verify JWT claims/signature and current registry/account state on protected requests; do not trust `getSession().user` alone or decoded-but-unverified claims.
- After verification, construct a request-scoped Supabase client that carries that request's verified user access token. Ordinary farmer reads/writes must use this client so PostgreSQL sees the authenticated user's identity and evaluates RLS with `auth.uid()`.
- Never use a service-role/secret-key client for ordinary farmer CRUD. Keep any privileged client isolated in a server-only module with narrow operations, explicit authorization checks and audit logging.
- Do not accept caller-supplied user IDs or roles as authority. Derive identity from the verified token; derive farm access from trusted database relationships and enforce it in both service logic and RLS.
- Generate database TypeScript types from the Supabase schema. Generated types do not replace Fastify/TypeBox runtime validation, constraints or authorization checks.
- Supabase JS is not a general transaction manager. Multi-row atomic operations must use reviewed PostgreSQL functions/RPC or another explicit transaction boundary. Prefer `SECURITY INVOKER`; strictly constrain and audit any required `SECURITY DEFINER` function.
- Keep all Supabase access behind domain-specific repositories. Routes call services; routes and page components do not construct ad hoc database queries.

### Selected migration controls

Use Supabase CLI SQL migrations in `supabase/migrations/`. Apply hosted migrations only through a protected, reviewed deployment step. Production migration credentials are separate from Render runtime credentials and are never available to browser code or ordinary request handlers. Do not make undocumented schema or policy edits directly in the production Dashboard. Test clean resets, upgrades, grants, RLS and privileged functions before deployment. Use forward-fix migrations; use expand/migrate/contract for risky changes rather than relying on destructive automatic rollbacks.

---

## 4. Database security and SQL injection prevention

### 4.1 SQL injection: mandatory query rules

All database access must use parameterized queries or a data-access library that safely binds values. User-controlled input must never be concatenated into SQL text.

**Unsafe pattern — never implement:**

```ts
// UNSAFE: input is inserted directly into SQL text.
const sql = "SELECT * FROM farms WHERE name = '" + farmName + "'";
```

**Safe pattern — illustrative only; adapt to the selected database library:**

```ts
// SAFE PRINCIPLE: the SQL structure and the supplied value are separate.
const result = await db.query(
  "SELECT id, name FROM farms WHERE name = $1",
  [farmName]
);
```

The example demonstrates the security principle, not a selected database or approved BroilerOS implementation.

Required rules:

1. Bind all values: names, search text, IDs, dates, quantities, filters and pagination values.
2. Never construct SQL by joining request values into query strings.
3. Dynamic table names, column names and sort directions cannot normally be bound as values. Select them only from a fixed server-side allowlist.
4. Do not accept arbitrary SQL fragments, raw filters or client-provided query expressions.
5. Review every raw SQL statement before merge. Document why raw SQL is needed and how parameters are bound.
6. Keep database access behind a small, reviewed data-access layer. Page components and route handlers must not issue ad hoc queries.
7. Validate types, lengths, ranges and allowed enum values at the API boundary. Parameterization prevents SQL injection; it does not replace validation or authorization.
8. Never return raw SQL, database stack traces, connection strings or driver errors to the client.
9. Use least-privilege database accounts. A query being parameterized does not make an over-privileged database account safe.
10. Add automated tests with SQL metacharacters and injection-shaped input. The values must be handled as data and must not alter query structure or access another account's records.

**ORM warning:** using an ORM does not automatically guarantee safety. Unsafe raw-query methods, string-built filters and untrusted dynamic identifiers can still create injection vulnerabilities. Review the actual query construction.

### 4.2 Tenant and farm data isolation

The local 6b1 migrations implement owner-only RLS for farms and houses.
`owner_user_id` defaults to `auth.uid()` and is neither insertable nor
updatable through authenticated table grants. House policies resolve ownership
through the parent farm. These migrations do not add HTTP routes or replace
backend authorization checks; batch and other farm-owned policies remain future
work.

Every farm-owned record must be scoped to an authorized farm on the server. This includes:

- Farms and houses.
- Batches and flock records.
- Expenses, sales and financial summaries.
- Farm photos and other private files.
- Marketplace listings and private enquiries.
- Exports, reports and data-request results.

Required behavior:

- Derive the acting user from the authenticated session, never from a trusted-looking `userId` in the request body.
- Load the target farm and verify the user's ownership or approved active membership before reading or changing child records.
- Verify that a batch belongs to the farm in the same authorized operation.
- Verify that a house belongs to the farm before assigning a batch.
- Verify listing ownership before editing, pausing or marking a listing sold.
- Verify enquiry visibility separately for sender, recipient and any explicitly authorized support role.
- Do not assume that knowing or guessing a UUID/ID grants access.
- Use a consistent response policy for inaccessible resources (for example, a non-disclosing 404 where appropriate) and document it.
- Apply authorization to exports and file downloads, not only ordinary page APIs.

If shared-farm membership is approved, its roles, invitation process, revocation behavior and access scope must be specified before implementation. Until then, do not silently introduce shared access.

### 4.3 Database accounts and privileges

Do not run the application using the database superuser, owner account or migration account.

Separate credentials by purpose where supported:

| Identity | Intended use | Required restriction |
| --- | --- | --- |
| Migration identity | Apply reviewed schema migrations during deployment | Used only by controlled deployment/migration process; not exposed to the running web app |
| Application identity | Normal API reads and writes | Only required schema/table operations; no database administration or role management |
| Backup identity | Create protected backups | Backup access only; credentials stored separately from application runtime |
| Reporting identity | Read-only operational reporting, if needed | Read-only and limited to approved reporting data |

Additional requirements:

- Restrict database network access to the backend and approved operational systems.
- Require encrypted connections when supported by the chosen hosting/database arrangement.
- Store credentials in deployment secrets, not source code, frontend environment variables or committed `.env` files.
- Rotate credentials after suspected exposure and as part of a documented operational process.
- Separate development, test and production databases and credentials.
- Do not copy production data into development/test without a documented, approved sanitization process.
- Use foreign keys, unique constraints, check constraints and transactions as defense in depth.
- Consider database row-level security only if supported by the chosen database and implemented with carefully tested session context. It is additional defense, not a substitute for application authorization.
- Do not expose a database administration port to the public internet.

### 4.4 Transactions and data integrity

Operations that change related records must be atomic. For example, creating a farm record that updates a flock ledger must either commit all required changes or commit none.

- Use database transactions for related writes.
- Enforce uniqueness and referential integrity in the database, not only in frontend validation.
- Use idempotency keys for retryable record creation where duplicate submissions are possible.
- Do not allow a flock count to become negative through concurrent requests.
- Do not let financial corrections silently erase the original event.
- Write the corresponding audit event in the same transaction for sensitive administrative/business changes where technically feasible.
- Define concurrency and correction rules before implementing offline synchronization.

---

## 5. Authentication

Authentication answers: **who is making this request?** It does not by itself answer what that identity is allowed to do.

### 5.1 Account lifecycle

Implement and test the adopted account lifecycle: farmer email/password
self-registration; invitation-only administrator accounts; mandatory email
verification before private farm APIs; email-only recovery with generic
responses; email-change verification; and BroilerOS session revocation after a
successful password reset. A definitive failed password update preserves
existing sessions. The adopted email-link target is 24 hours, but effective
local/hosted Supabase expiry remains unverified. Refer to the
[Phase 4 plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md) for the full callback,
session, failure-recovery, and approval-gate requirements. Do not add SMS or
phone OTP.

### 5.2 Password handling

Supabase Auth is the selected email/password provider and owns password
storage, hashing, verification, and its password policy. BroilerOS must not
store password hashes or implement a parallel password system. Never log
passwords, recovery tokens, or authentication request bodies. Rate-limit
sign-in and recovery, use generic recovery responses, and require
reauthentication for sensitive account changes where appropriate. If the
identity provider is changed later, document and approve that change before
introducing any application-owned credential storage.

### 5.3 Browser/PWA session security

The selected BroilerOS pattern is a BFF: the browser only calls Fastify and does not need to read Supabase tokens. The server owns the session cookie and refresh flow. This is different from a browser-direct Supabase integration, where browser JavaScript needs access to the session to call Supabase itself.

For a browser/PWA application, prefer a server-managed session using a cookie configured with:

- `HttpOnly` so browser JavaScript cannot read the session cookie.
- `Secure` in deployed HTTPS environments.
- An appropriate `SameSite` setting based on the deployment and cross-site requirements.
- A narrow cookie scope and appropriate expiry.
- Session identifier rotation after authentication and privilege changes.

If the chosen architecture requires a different token design, document the threat model and storage choice before implementation. Do not put long-lived session secrets in `localStorage`.

For cookie-authenticated state-changing requests:

- Implement CSRF protection appropriate to the framework and cookie design.
- Validate request origin where appropriate.
- Do not treat CORS as a substitute for CSRF protection.
- Do not permit arbitrary origins with credentialed requests.

### 5.4 Authentication abuse protection

- Rate-limit sign-in, password recovery, registration, invitation acceptance and other abuse-sensitive endpoints.
- Apply progressive delays or temporary controls without creating an easy denial-of-service path against a named user.
- Monitor repeated failures and suspicious session patterns.
- Use secure, single-use, expiring recovery tokens if password recovery is implemented.
- Revoke active sessions after recovery and account disable.
- Require stronger authentication for privileged admin accounts; MFA should be a production requirement for admin access if the selected identity/session system can support it safely.

---

## 6. Authorization: farmer, farm and resource access

Authorization answers: **what is this authenticated identity allowed to do?**

### 6.1 Deny by default

- Every protected endpoint must declare its required access policy.
- Missing permission means deny.
- Unknown roles and unknown permission values mean deny.
- The server must not trust a role, permission, owner ID, farm ID or admin flag supplied by the browser.
- Frontend route guards are useful for navigation but are not enforcement.
- Authorization must be checked on every request, including direct API calls and background jobs.

### 6.2 Resource-level checks

A successful login must not grant access to every farm. The server must check access to the specific farm and resource being requested.

Examples:

- A farmer who owns Farm A cannot read Farm B by changing a URL ID.
- A farmer cannot edit another user's expense by submitting its ID.
- A user cannot add a record to a batch belonging to a farm they cannot access.
- A marketplace buyer cannot read a seller's private farm records merely because a listing is public.
- A revoked farm member cannot continue accessing the farm through an old session or previously cached permission.
- A user cannot export records belonging to another farm.

Perform checks in trusted backend services/data-access operations, not only in route components.

### 6.3 Prevent mass assignment

Never bind an arbitrary request body directly to a database model.

Use operation-specific request schemas and explicitly select fields the caller is allowed to change. Reject or ignore server-controlled fields supplied by a client, including:

- `role`, `adminRole`, `isAdmin`, `permissions`.
- `ownerId`, `createdBy`, `userId` where identity is derived from the session.
- `farmId` or `batchId` unless independently authorized and validated.
- `createdAt`, `updatedAt`, audit actor and approval timestamps.
- Moderation decision, reviewer identity or publication status where the caller lacks that permission.
- Calculated totals or authoritative flock balances.

The server must calculate or derive trusted fields itself.

---

## 7. Admin identity, roles and permissions

The current frontend defines three admin role concepts in `src/data/admin.ts`:

- `owner`
- `moderator`
- `content_reviewer`

These are verified frontend role labels, not a completed backend RBAC system. The matrix below is a **proposed starting point**, not an approved final policy. Confirm it before creating production admin accounts.

### 7.1 Proposed permission matrix

| Capability | Owner | Moderator | Content reviewer |
| --- | --- | --- | --- |
| View operational overview | Yes | Limited | Limited |
| View system health metrics | Yes | Limited | Limited |
| Search farm metadata | Yes | Limited, minimum necessary | No by default |
| View private farm records | No by default; only through approved support-access process | No | No |
| Request temporary support access | Yes, subject to policy | Request only if approved | No |
| Moderate marketplace reports/listings | Yes | Yes | No |
| Warn or restrict marketplace users | Yes | Only if explicitly approved | No |
| Draft/review knowledge guides | Yes | No by default | Yes |
| Publish knowledge guides | Yes, subject to required review gates | No | Only if separate approval policy allows |
| Assign admin roles/invitations | Yes, with safeguards | No | No |
| Revoke admin access | Yes, with safeguards | No | No |
| Review privacy/data requests | Yes, subject to verification | No by default | No |
| Read security/admin audit events | Yes | Limited to own moderation actions if approved | No by default |
| Change security configuration | Restricted owner operation; deployment controls may be separate | No | No |

**Important policy decisions still required:**

1. Whether the owner role may ever inspect private farmer records and under what approval/consent process.
2. Whether moderators may warn, suspend or restrict accounts, and the appeal process.
3. Whether content reviewers may publish or only recommend publication.
4. Whether system health metrics reveal any sensitive infrastructure information.
5. Whether more than one owner account is required and how ownership is transferred.

Until approved, use the narrower permission set: deny access rather than infer permission.

### 7.2 Admin provisioning and privilege escalation controls

- No public self-registration may create an admin account.
- No farmer can promote themselves by changing a request field or browser state.
- Admin accounts must be created through a controlled invitation/provisioning process.
- Invitations must be random, single-use, time-limited and bound to the intended identity.
- Role grants and revocations must record the actor, target, role, reason and timestamp.
- The server must verify that the acting admin has permission to grant the requested role.
- Prevent an admin from granting themselves additional privileges.
- Protect against accidental removal of the final active owner. Define a recovery procedure that does not depend on an ordinary user being able to promote themselves.
- Role changes must invalidate or refresh affected sessions/authorization state promptly. A revoked admin must not retain access through an old session.
- Require re-authentication and, where available, MFA for sensitive role and ownership changes.
- Do not store the only authority for an admin role in frontend state or a user-editable profile field.

### 7.3 Admin route and API requirements

The current admin route rendering in `src/App.tsx` is preview behavior. Before production:

- Protect all admin routes with an authentication check for an active admin identity.
- Protect every admin API endpoint independently with server-side permission checks.
- Do not expose admin data in a response and rely on the UI to hide it.
- Test direct navigation to every admin URL as a farmer.
- Test direct API calls as a farmer, moderator and content reviewer.
- Return a clear authorization error without leaking protected data.
- Ensure the backend—not the frontend—determines the current admin role and permissions.

---

## 8. Temporary support access to farmer data

The admin preview includes support-access concepts. A reason entered into a form is not sufficient authorization to inspect a farmer's private data.

Keep this capability unavailable in live mode until the following policy is approved and implemented:

1. Define exactly which data can be accessed (metadata only, or specific farmer records).
2. Define who may request access and who may approve it.
3. Decide whether farmer consent/notice is required and how it is recorded.
4. Default to read-only access.
5. Require a specific reason and target farm/account.
6. Grant access for a short, fixed period with automatic expiry.
7. Allow immediate revocation.
8. Show the farmer an access history/notice if required by the approved policy.
9. Log each access and each sensitive resource viewed, not just the initial grant.
10. Mask fields not needed to resolve the support issue.
11. Prohibit credential sharing or impersonation as a substitute for support access.
12. Ensure support access cannot be used to change admin roles or bypass other controls.

---

## 9. Audit logging and accountability

Audit logs are security records, not ordinary application debug logs.

Record security-sensitive events, including:

- Successful and failed authentication events (without secrets).
- Session creation/revocation and account disable.
- Admin invitation, acceptance, role grant and role revocation.
- Permission-denied admin actions where useful for detection.
- Support-access request, approval, use, expiry and revocation.
- Marketplace moderation decisions and their reasons.
- Knowledge review, veterinary sign-off and publication.
- Privacy export/deletion request and completion.
- Changes to sensitive farm or financial records, including correction/reversal events.
- Security configuration changes.

Each audit event should include, as appropriate:

- Event ID and timestamp.
- Actor identity and effective role.
- Action and target resource type/ID.
- Outcome (success/denied/failure).
- Reason or justification for sensitive admin actions.
- Request/correlation ID.
- Relevant before/after values for sensitive changes, with secrets and unnecessary personal data excluded.
- Whether the action occurred under temporary support access.

Controls:

- Ordinary users and admins must not be able to edit or delete audit events through application APIs.
- Restrict audit reading to explicitly authorized roles.
- Protect audit storage against accidental modification and unauthorized access.
- Write audit records transactionally with the action when feasible, so a sensitive action cannot succeed while its required audit record silently fails.
- Define retention and export controls before production.
- Do not put passwords, session tokens, reset links, full private messages or unnecessary personal data into logs.

---

## 10. API, browser and application security

### 10.1 Request validation

- Validate every request on the server using explicit schemas.
- Reject unexpected fields on sensitive operations.
- Enforce maximum string lengths, array sizes, pagination limits and request body sizes.
- Validate numeric values as finite and within domain-approved bounds.
- Validate enum values against server-side allowlists.
- Validate date/time formats and timezone assumptions.
- Treat all browser input, query parameters, headers and uploaded metadata as untrusted.

### 10.2 CORS and security headers

After the deployment origins are selected:

- Allow only the exact trusted frontend origins required.
- Do not use wildcard origins with credentialed requests.
- Restrict allowed methods and headers.
- Configure security headers appropriate to the framework and deployment, including a considered Content Security Policy, frame restrictions, MIME-sniffing protection and referrer policy.
- Deploy HTTPS and enable HSTS only when the domain and HTTPS configuration are ready.
- Avoid unsafe inline scripts and broad third-party script allowances; test CSP against the actual application before enforcing it.

CORS is a browser access policy, not authentication or authorization.

### 10.3 XSS and output handling

- Render user-provided text as text, not executable HTML.
- Avoid unsafe HTML rendering. If rich text is later required, use a maintained sanitizer with a narrow allowlist.
- Validate URLs before rendering user-submitted links.
- Keep dependencies updated and review packages that process HTML, markdown, images or URLs.
- Use CSP as an additional layer, not as a replacement for safe output handling.

### 10.4 Rate limiting and abuse

Apply rate limits and abuse controls to sign-in, recovery, invitations, marketplace enquiries, listing/report submission, search and expensive exports. Set thresholds from observed usage and operational capacity; do not invent arbitrary product limits in the UI.

Return a consistent rate-limit response and avoid leaking account existence.

---

## 11. File and image upload security

The roadmap describes possible farm and marketplace photos, but a production upload flow is not yet established. Do not enable uploads until the storage and access design is approved.

Required controls when uploads are introduced:

- Allow only explicitly supported file types.
- Check actual file content/signature; do not trust filename extensions or browser-supplied MIME type.
- Enforce maximum file size, image dimensions and processing limits.
- Generate random server-side storage names; do not use the user filename as a storage path.
- Re-encode supported images where practical to remove unwanted metadata and malformed payloads.
- Scan files where an appropriate scanning service is available.
- Store private farm images in private storage by default.
- Authorize every private image read/download.
- Use short-lived, narrowly scoped download links if direct object-storage access is used.
- Prevent path traversal and executable content hosting.
- Define deletion behavior for replaced, rejected and account-deleted files.
- Rate-limit upload operations and monitor storage abuse.

A public marketplace image may be public only after the listing is approved for public visibility. It must not make the rest of the farm's files public.

---

## 12. PWA, browser storage and shared-device privacy

The PWA must be treated as a potentially shared-device application.

Required behavior:

- Do not cache authenticated API responses or private farmer/admin data in the service worker's general static asset cache.
- Define explicit cache rules for every API route before enabling any API caching.
- Do not persist long-lived authentication secrets in `localStorage`.
- On sign-out, clear user-specific in-memory state and any private local cache/queued data according to the approved retention and offline policy.
- On account switch, ensure data from the previous account cannot appear in the new account's workspace.
- On account disable or session expiry, stop showing stale private data and require re-authentication.
- Avoid exposing private information in browser notifications, URLs, analytics or crash reports.
- If offline capture is later approved, encrypt or otherwise protect sensitive local data where feasible, define device-loss behavior, and test logout/account-switch cleanup.
- Do not claim offline sync until conflict, retry, idempotency and data-retention behavior are implemented.

The current PWA auto-update configuration does not by itself implement these privacy controls.

---

## 13. Secrets, deployment and infrastructure

- Keep secrets on the server/deployment platform only.
- Never place database credentials, signing keys or private API keys in `VITE_*` variables or other frontend build-time configuration.
- Do not commit `.env`, production credentials, private keys or backup files.
- Maintain separate secrets per environment.
- Restrict who can view or change deployment secrets.
- Rotate credentials after suspected disclosure, staff/maintainer changes where appropriate, or a security incident.
- Pin and review dependencies; enable vulnerability alerts/scanning where available.
- Apply security updates to runtime, framework, database and server dependencies.
- Restrict database and administrative infrastructure network access.
- Use least-privilege deployment identities.
- Separate application deployment from database administration.
- Document rollback and emergency access procedures.
- Avoid exposing detailed stack traces or internal infrastructure details in production responses.

No hosting vendor or database provider is selected by the current backend roadmap. Apply these requirements to whichever stack is approved.

---

## 14. Backups, recovery and data retention

Backups contain the same sensitive data as the live database and must be protected accordingly.

- Encrypt backups at rest and in transit where supported.
- Restrict backup access to a small set of authorized operators.
- Store backup credentials separately from application credentials.
- Define backup frequency, retention and recovery-point expectations before onboarding real farms.
- Monitor backup success/failure.
- Test restoration into an isolated environment before a production pilot and repeat periodically.
- Document recovery steps, responsible operator and required secrets.
- Ensure restored systems do not accidentally send real notifications or run production jobs.
- Define retention and deletion policy for live records, audit records, uploaded files and backups.
- Do not promise immediate deletion from every backup until the retention/expiry behavior is defined and implemented.

---

## 15. Security testing and mandatory acceptance cases

Security tests must run against the backend/API and database layer. A screenshot or a hidden button is not evidence of authorization.

### 15.1 Authentication tests

- Unauthenticated request to a protected farmer API is rejected.
- Unauthenticated request to every admin API is rejected.
- Invalid, expired and revoked sessions are rejected.
- Password reset tokens are single-use and expire.
- Password reset/account disable invalidates existing sessions according to policy.
- Repeated sign-in/recovery attempts trigger rate limits.
- Authentication errors do not reveal whether an account exists.
- Admin authentication meets the approved stronger-authentication requirement.

### 15.2 Authorization and role tests

- A farmer opening `/admin` cannot access admin data or actions.
- A farmer calling an admin endpoint directly is denied.
- Changing `role`, `isAdmin` or `permissions` in a request does not change privileges.
- A moderator cannot grant themselves the owner role.
- A content reviewer cannot read private farm finance records.
- A moderator cannot perform owner-only invitations or role changes.
- A revoked admin's old session no longer grants admin access.
- A user cannot access another farm, house, batch, record, expense, sale or private file by changing an ID.
- A user cannot access another user's export or data-request result.
- A public listing does not expose private farm records or contact details that the owner has not chosen to share.
- Support access cannot exceed its approved scope and expires/revokes correctly.

### 15.3 SQL injection and data-access tests

- SQL injection-shaped values in search, filter, sort and form fields are treated as data.
- Quotes, comment markers and boolean expressions do not change query structure.
- Dynamic sort/column inputs outside the allowlist are rejected.
- Raw query paths are reviewed and tested.
- Search and pagination cannot bypass farm scoping.
- Database application credentials cannot perform schema administration or create privileged database users.
- Database constraint and transaction tests cover concurrent flock/financial updates.

### 15.4 Other security tests

- Mass-assignment attempts cannot change owner, role, approval or audit fields.
- CSRF attempts are rejected for cookie-authenticated state-changing requests.
- Untrusted origins cannot use credentialed APIs.
- Oversized and invalid file uploads are rejected.
- Uploaded content cannot execute as server code.
- Private API responses are not present in public service-worker caches.
- Logout and account switching clear private client state.
- Error responses and logs do not expose secrets or unnecessary personal data.
- Backup restoration is demonstrated and documented.

### 15.5 Release blockers

Do not onboard real farms while any of the following is true:

1. Admin APIs are accessible without server-side role checks.
2. Farm-owned resources lack resource-level ownership/membership checks.
3. Database queries concatenate untrusted input.
4. Production application credentials have database superuser privileges.
5. Passwords or long-lived session secrets are exposed to browser storage or logs.
6. Admin role grants/revocations are not controlled and auditable.
7. Private farmer data is exposed through public files, API caches or exports.
8. Backups are not protected or restoration has never been tested.
9. Critical authentication, authorization or data-isolation tests fail.

---

## 16. Incident response minimum

Before production, write a short operational procedure covering:

1. How to report a suspected security incident.
2. Who can disable affected accounts, revoke sessions and rotate credentials.
3. How to isolate a compromised deployment or database credential.
4. How to preserve relevant logs and audit evidence.
5. How to assess which users/farms/data may have been affected.
6. How to restore service safely and verify integrity.
7. Who decides user/regulatory notifications and obtains appropriate legal guidance.
8. How the incident, root cause, corrective actions and tests are documented.

Do not delete evidence or silently rewrite audit history during incident handling.

---

## 17. Implementation order and dependencies

Security work must be implemented before or alongside the feature it protects.

| Order | Security work | Dependency / reason | Exit evidence |
| --- | --- | --- | --- |
| 1 | Confirm backend stack, database and deployment model | Concrete controls depend on actual framework/database capabilities | TypeScript/Node.js/Fastify, Supabase and Render decisions documented |
| 2 | Secrets and environment separation | Prevent credentials entering source/client builds | Secret inventory and environment checks |
| 3 | Database roles, migrations and safe data-access layer | Establish least privilege and parameterized query rules before domain writes | Migration/app/backup identities tested; query review |
| 4 | Authentication and session lifecycle | Identity is required before private data exists | Login, recovery, expiry, revocation and abuse tests |
| 5 | Authorization primitives and farm scoping | Protect every farmer-owned record | Cross-farm IDOR tests pass |
| 6 | Admin provisioning and RBAC | Admin preview must not become a production privilege bypass | Approved matrix and direct API tests pass |
| 7 | Audit trail | Sensitive operations need accountability | Tamper-resistant application behavior and transaction tests |
| 8 | Core farm, batch, record and financial services | Data correctness depends on access control and transactions | Ownership, validation, concurrency and audit tests |
| 9 | Marketplace and file storage controls | Public/private boundaries and abuse risks | Listing privacy, upload and moderation tests |
| 10 | PWA private-data rules | Protect shared devices and cached state | Cache inspection, logout and account-switch tests |
| 11 | Backups, monitoring and incident response | Required before real farm data is entrusted to the service | Restore rehearsal and operational runbook |
| 12 | Independent security review and pilot gate | Validate the complete system | Findings resolved or explicitly accepted before pilot |

Do not begin with admin dashboards or advanced infrastructure while identity, farm isolation and safe database access remain unresolved.

---

## 18. Decisions that still require approval

This document intentionally does not guess the following:

1. Backend framework/runtime, Supabase JS data-access client and Supabase CLI migration workflow.
2. Hosting provider, deployment topology and secret manager.
3. Sign-in identifier and recovery method.
4. Whether admin MFA is provided by the selected identity system or a separate approved mechanism.
5. Whether a farm can have multiple members and the membership permission model.
6. Final owner/moderator/content-reviewer permission matrix.
7. Whether support access can reveal private farmer records, who approves it and whether farmer consent is required.
8. Admin invitation and owner-recovery procedure.
9. Audit retention period and who can export audit events.
10. Data retention/deletion rules and backup expiry.
11. Whether any offline data is stored locally and its protection/cleanup behavior.
12. Whether marketplace photos are public by default or only after listing publication.
13. Applicable privacy/legal obligations and notification process; obtain appropriate Uganda-specific legal review before production rather than assuming compliance from technical controls alone.

Until a decision is made, use the restrictive behavior: deny, disable or mark unavailable. Do not create permissive defaults.

---

## Adopted authentication session lifetime policy

BroilerOS adopts a persistent, low-friction farmer login policy:

- Farmers normally sign in once and remain signed in across browser closes and device restarts.
- The authentication cookie is persistent and server-managed.
- A session expires after **90 days of inactivity**.
- A session has an **absolute maximum age of 180 days** from original sign-in; normal activity cannot extend this cap.
- Valid activity may renew the rolling inactivity window.
- Each device/browser has a separate revocable session.
- Logout revokes the current session. Password/security events and account disablement revoke affected sessions.
- High-risk account/security actions may require fresh authentication; ordinary farm work should not repeatedly prompt for a password.

The backend validates every protected request; a cookie is a session credential, not proof of permission to access every farm or resource. Enforce cookie/server expiry agreement, secure cookie attributes, CSRF protection, token secrecy, refresh-token rotation safety and session revocation. These are adopted requirements, not implemented controls. The detailed policy and implementation requirements are in [Backend Folder Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md), section 3.1.1.

## 19. Definition of security readiness

BroilerOS is not security-ready merely because authentication screens exist or a database connection works.

The security foundation is ready for a controlled farmer pilot only when:

- Authentication and session lifecycle are implemented and tested.
- Every protected API has explicit server-side authorization.
- Farm/resource ownership isolation is tested against cross-account access.
- Admin roles and permissions are approved, enforced and auditable.
- SQL access uses parameterized queries and reviewed allowlists for dynamic query structure.
- Database credentials follow least privilege and are not exposed to the browser or source control.
- Sensitive operations use transactions and integrity constraints.
- Private files, exports, logs and PWA caches do not leak protected data.
- Admin support access is disabled unless its complete policy and controls are implemented.
- Backups are encrypted/restricted as supported and a restore rehearsal has passed.
- Security tests pass and unresolved high-risk findings are addressed or explicitly accepted by the project owner.
- Incident response and operational ownership are documented.

**Security principle:** no screen, route, identifier, role label or client-side state is trusted as proof of permission. The backend must verify identity, authority and resource ownership on every protected operation.

## Adopted account registration and email verification policy

**Decision status:** Approved 2026-12-08. **Implementation status:** Not implemented.

- Farmers may self-register without an invitation.
- Administrator accounts are invitation-only. Public registration must not accept a user-selected administrator role; trusted server-side authorization controls invitations and role grants.
- Email verification is mandatory before private farm functionality. Unverified users may access public information, but cannot create farms or access private farm records. Enforce this at the API and database authorization boundaries, not only in the UI.
- The adopted verification-link target is 24 hours. The effective local and hosted Supabase expiry is unknown until inspected and tested; do not state that the provider currently enforces 24 hours or change the adopted target based on a documentation default alone.
- Successful verification automatically establishes the persistent server-managed Fastify BFF session. Supabase access/refresh tokens must not be exposed to browser JavaScript.
- Password recovery is email-only; SMS authentication and recovery are excluded. Recovery responses must not reveal whether an account exists.
- Successful password reset revokes existing sessions; the user signs in again.
- Changing an email address requires verification of the new address.
- Supabase Auth handles password storage and verification. BroilerOS must not store plaintext passwords or create a parallel password system.
- Email verification proves mailbox control only; it is not identity, farm-ownership or professional-qualification verification.

**Required security tests:** unverified direct API access is denied; public farmer registration cannot grant admin privileges; inspect and test the effective local/hosted expiry around the boundary for confirmation, recovery, email changes and invitations against the adopted 24-hour target; successful verification creates the intended persistent BFF session; successful password reset invalidates existing sessions while definitive failure preserves them; email change remains unverified until the replacement address is verified; no SMS path exists.

The detailed workflow and acceptance criteria are in [Backend Folder Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md), under “Adopted account registration and email verification policy”. These are approved requirements, not implemented controls.

