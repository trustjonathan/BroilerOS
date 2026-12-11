# Phase 4 — Authentication and Sessions

**Status: PLANNING COMPLETE — IMPLEMENTATION NOT STARTED**

This plan is based on the current BroilerOS repository and the official Supabase
and Fastify documentation linked below. It is an implementation plan, not
evidence that authentication is deployed. Re-check package versions and provider
behavior when implementation is approved.

## 1. Scope and current state

Phase 4 establishes email/password identity, verified account access, the
server-managed browser session, recovery, and authorization context before
private farm APIs are exposed. Supabase Auth is the identity and password
provider; Fastify remains the only API used by the PWA. No application code,
dependency, migration, Supabase configuration, Docker state, or database state
was changed for this plan.

Repository baseline:

- The working branch is `gpt-branch`; the current commit is
  `103e1e9676f958565b06aeb266453ba139edf813`.
- The repository pins Node.js 22.23.5 and Supabase CLI 3.5.0.
- The root frontend declares React and React DOM `^19.1.1`. It has no Supabase
  client or authentication dependency.
- The backend declares Fastify `^5.0.0`; its lockfile resolves Fastify 5.12.8.
  The backend has no Supabase client, cookie, CORS, CSRF, session, or rate-limit
  plugin dependency. Its current application is a health-only Fastify server;
  its environment parser has no auth, cookie, CORS, or session settings.
- `WorkspaceDataProvider` defaults to the in-memory demo source. The app has no
  auth provider or protected-route behavior. The profile sign-out control
  explicitly reports that sign-out is unavailable.
- `supabase/config.jsonc` has the dedicated BroilerOS local ports and no
  authentication settings. `supabase/migrations/` contains only its README;
  there are no application migrations or tables yet.
- The existing backend and security documents describe the intended BFF
  architecture, but some policy and password-storage statements conflict; see
  [Documentation discrepancies](#8-documentation-discrepancies-to-resolve).

## 2. Product requirements to preserve

Treat these as adopted product requirements, not implemented behavior:

- Farmers may self-register using email and password. Email verification is
  mandatory before private farm APIs are available.
- The adopted verification-link target is 24 hours, but effective local and
  hosted Supabase expiry remains unverified. Successful verification should
  establish the persistent application session.
- The 24-hour email expiry is the current adopted product requirement. The
  security recommendation and final expiry decision are recorded in
  [Email-token expiry](#31-email-token-expiry-24-hours-versus-one-hour).
- Administrators are invitation-only. Public registration must never accept or
  grant a role, permission, or admin flag.
- Recommend mandatory TOTP MFA before initial administrator access. Do not
  enable admin access until the MFA enforcement and lost-device recovery
  procedure are approved and tested.
- Password recovery is email-only, returns a generic response that does not
  disclose account existence, and revokes existing sessions after a successful
  reset. SMS is out of scope.
- Each browser/device has its own persistent, revocable session. Valid
  authenticated activity rolls the inactivity deadline forward up to 90 days;
  the absolute maximum age is 180 days from original authentication.
- A password, recovery token, Supabase access token, refresh token, session
  identifier, or privileged key must never be logged or exposed to frontend
  JavaScript.

Do not treat UI route hiding or demo role labels as authorization. The backend
must enforce identity, account status, and permissions on every protected
operation. The role-to-permission matrix and production admin MFA requirement
still need explicit confirmation before admin features are enabled.

## 3. Verified provider and framework behavior

### Supabase Auth

- Supabase Auth owns password verification and its credential storage. The
  application should send credentials to Supabase Auth over TLS and must not
  add a second password table, password hash, or parallel password system.
- Email confirmations are disabled by default in local Supabase development;
  hosted projects enable them by default. The current BroilerOS config has no
  auth settings, so both local and hosted settings must be made explicit before
  testing the verification gate.
- The local CLI config documents `auth.email.otp_expiry` with a 3600-second
  default. Other current Supabase Auth documentation describes email link/OTP
  expiry differently; do not infer the effective local or hosted value from a
  JavaScript method reference or a config default alone.
- No hosted Supabase project or hosting plan is linked to this repository, so
  hosted-plan availability and settings cannot be confirmed in this task.
- `verifyOtp` accepts a token hash and is documented as logging in the user.
  This supports a server callback that can establish the BFF session, but the
  exact callback, session persistence, and email-client link-scanner behavior
  remain integration-test requirements.
- Current Supabase references are inconsistent about defaults: the JavaScript
  Auth reference cited for review reports 24 hours, while the CLI config
  reference lists `auth.email.otp_expiry` as 3600 seconds and the current
  passwordless guide says magic links and email OTPs expire after one hour.
  The linked JavaScript method references do not establish an effective
  per-flow runtime TTL. The passwordless guide also says changing Email OTP
  expiration affects magic links and email links for confirmation, recovery,
  email changes, and invitations. Treat this as a documentation/default
  discrepancy until the effective service configuration and actual per-flow
  behavior are measured.
- The repository's `supabase/config.jsonc` currently has no `auth` section, so
  it does not explicitly set `auth.email.otp_expiry`; there is no linked hosted
  project to inspect. Neither environment's effective TTL has been verified.
- Supabase sessions default to indefinite lifetime and allow multiple active
  sessions. The documented session timeout controls are available on Pro plans
  and above. Timeout enforcement happens when a session is next refreshed, and
  an access JWT can remain usable until its expiry after the session timeout or
  sign-out. The default access-token expiry is one hour.
- Refresh tokens rotate and are generally single-use. The documented default
  reuse interval is 10 seconds. Concurrent refreshes must be serialized or
  otherwise made atomic; a stale-token race outside the reuse interval can
  invalidate a session.
- JavaScript `signOut()` defaults to global scope, which signs out all devices.
  The implementation must explicitly use local scope for ordinary device
  logout. A revoked access JWT remains valid until its `exp` time.
- `getUser(jwt)` verifies the user through an Auth-server network request.
  `getClaims(jwt)` verifies JWT signature and expiry, normally using cached
  JWKS, but does not by itself establish that the backing session has not been
  revoked. `getSession()` alone is not proof of identity.
- The official `@supabase/ssr` guide stores access and refresh tokens in
  cookies shared between browser and server. Its default cookie is token
  bearing and may be chunked; the guide notes that client-side JavaScript
  normally needs token access. That approach does **not** satisfy BroilerOS's
  strict requirement that the browser not receive or store Supabase tokens.

### 3.1 Email-token expiry: 24 hours versus one hour

The adopted BroilerOS requirement remains **24 hours**. `86400` seconds is
24 hours and `3600` seconds is one hour. No setting has been changed. The
final product choice remains unresolved: retain 24 hours, change to one hour,
or defer the choice. Until explicitly changed, 24 hours remains the adopted
target, not a verified effective Supabase value.

The published references disagree about defaults and do not by themselves prove
the behavior of the pinned local Auth service or the eventual hosted project.
The CLI config exposes `auth.email.otp_expiry`; the current passwordless guide
says changing Email OTP expiration also changes magic links and links for
confirmation, recovery, email changes, and invitations. Verify that shared
setting against each actual flow and Auth version rather than assuming every
email template follows the same effective TTL.

| Expiry | Farmer signup/verification | Password recovery and email changes | Administrator invitations |
|---|---|---|---|
| **One hour** | Smaller exposure window if a mailbox or link is compromised, but more farmers with intermittent connectivity, delayed email, or limited device access may need to request a replacement link. | Shorter time for an exposed recovery link to be used to change a password, or an exposed email-change link to redirect account control. | Limits the time an invitation can be accepted by someone who gains access to the recipient's mailbox. |
| **24 hours** | More tolerant of delayed delivery, low-connectivity settings, and infrequent access; fewer expired-link support cases. | Extends the useful lifetime of bearer credentials for password recovery and email changes, not just signup confirmation. | Extends the period during which a stolen or forwarded invitation can be accepted; especially sensitive because an invitation can lead to privileged access. |

Both settings require single-use tokens, verified recipient identity, rate
limits, safe callbacks, and an unverified-account API gate. A longer TTL does
not make these controls optional. In particular, successful email confirmation
must not by itself grant administrator authority.

**Security recommendation, not an adopted decision:** if runtime tests confirm
that the selected setting governs all four email flows, prefer an effective
one-hour lifetime if the owner chooses to change the current requirement,
because it shortens exposure for recovery, email changes, and invitations too.
A 24-hour lifetime is more tolerant of delayed delivery and limited
connectivity. Preserve the adopted 24-hour requirement unless the owner
explicitly chooses otherwise; do not infer a choice from Supabase's defaults.

### 3.2 Required expiry inspection and behavior tests

Before implementation approval, establish the configured and observed expiry
separately for local Supabase and a hosted non-production project:

1. Record the pinned Supabase CLI and Auth service versions. Inspect
   `supabase/config.jsonc` for an explicit `auth.email.otp_expiry`; the current
   file omits it. Use a documented CLI/Auth diagnostic to inspect the
   non-secret resolved local setting. If the toolchain does not expose that
   value, record it as unknown rather than dumping container environment
   variables or treating a documentation default as proof. Record the exact
   JavaScript Auth reference URL and review date behind the reported 24-hour
   default; the currently linked `signInWithOtp`/`verifyOtp` method pages do
   not specify a per-flow runtime TTL.
2. For hosted non-production, inspect the project's **Email OTP expiration**
   setting in Auth configuration and, where available, corroborate it with a
   read-only Management API configuration response. Record only the effective
   seconds and project/Auth version; never include access tokens or secrets.
   The production value must later be checked independently and must not be
   inferred from the non-production project.
3. Use isolated test identities and a local email catcher or non-production
   mail sink. Test confirmation, password recovery, email change, and user
   invitation separately. For any template that delivers a numeric OTP as
   well as a link, test both token forms. Do not use real farmers' accounts or
   production email.
4. For each flow, record issuance time and configured TTL; verify a fresh
   token succeeds before expiry and is single-use, then verify an unused token
   fails after the configured boundary. Test just-before and just-after
   expiry with the actual setting (including the full 24-hour interval if
   that value is selected), and record the actual Auth response without
   recording the token or hash.
5. Repeat the matrix locally and on hosted non-production. Compare the
   observed TTLs across flows and against the setting. If a flow differs, a
   documentation default disagrees with runtime, or a setting cannot be read,
   keep the final expiry decision unresolved and block release until explained.

These are planned checks, not results from this documentation task. No local
or hosted setting was changed or tested here.

### Fastify compatibility

The official Fastify plugin compatibility tables currently list:

| Candidate | Published Fastify 5 compatibility | Current repository status |
|---|---|---|
| `@fastify/cookie` | `>=10.x` supports Fastify `^5.x` | Not installed |
| `@fastify/cors` | `^11.x` supports Fastify `^5.x` | Not installed |
| `@fastify/csrf-protection` | `>=7.x` supports Fastify `^5.x` | Not installed |
| `@fastify/rate-limit` | `>=10.x` supports Fastify `^5.x` | Not installed |
| `@supabase/supabase-js` | Framework-neutral client intended for the backend data/auth boundary | Not installed; version not selected |
| `@supabase/ssr` | SSR cookie helper, not a Fastify-specific BFF session store | Not installed; token-cookie behavior conflicts with the strict token-storage requirement |

These are upstream compatibility ranges, not selected or lockfile-verified
versions. Pin exact versions during implementation and run the test suite under
the repository's required Node.js 22.23.5. No direct Fastify/Supabase cookie
adapter is currently established by the repository or by the cited official
guides.

## 4. Recommended BFF session design

The user has accepted this architecture: Supabase Auth owns identity and
password authentication; Fastify is the BFF; the browser receives only an
opaque HTTP-only cookie; provider tokens remain server-side; and a durable
BroilerOS session registry controls application validity. Normal farmer data
operations use a user-scoped JWT so PostgreSQL RLS remains active. The registry
is a separate security boundary, not a second password or identity provider.

### 4.1 Opaque cookie identifier

- Generate 32 cryptographically random bytes for each login and encode them as
  base64url. Do not derive the identifier from a user ID, timestamp, JWT, or
  other predictable value. Rotate it on login and privilege-sensitive
  transitions.
- Put only this opaque identifier in the host-only cookie. Use `HttpOnly`,
  `Secure` in production, `Path=/`, no `Domain`, and the approved `SameSite`
  setting. Never put provider tokens, serialized provider sessions, role data,
  or account status in the cookie.
- Store only `SHA-256(cookie_identifier)` in PostgreSQL. The 256-bit random
  input makes offline guessing infeasible; never store the raw cookie value.
  Compare hashes in constant time where comparison is performed in the app.
- The cookie expiry is not authoritative. Every protected request must check
  server-side revocation, inactivity, and absolute-expiry state.

### 4.2 Session registry contents and protection

The proposed private registry needs, at minimum: session UUID; unique cookie
identifier hash; user UUID; Supabase `session_id`; encrypted access and refresh
tokens; token/key versions; access-token expiry; creation, last-qualified
activity, and absolute-expiry timestamps; refresh generation, unique lease
owner, monotonically increasing fencing value, lease deadline, and refresh
state; the auth-recovery generation captured at issuance; revocation state,
time, and actor; and a minimal device label if user-facing device management
is approved. Do not store passwords, raw cookie IDs, or unnecessary device
fingerprints.

- Use authenticated encryption for provider tokens at rest (for example,
  AES-256-GCM or an approved envelope-encryption service). Store the nonce,
  ciphertext, authentication tag, and key-version identifier. Bind the
  ciphertext to the session UUID and user UUID as associated data so ciphertext
  cannot be moved between records unnoticed. Encrypt access JWTs as well as
  refresh tokens.
- Keep encryption keys outside PostgreSQL, separate from database credentials
  and Supabase API keys, in the backend's protected secret store or a KMS.
  Never log the key or plaintext tokens.
- Version keys explicitly. For rotation, write new records with the new key,
  retain the old decrypt-only key temporarily, re-encrypt active records in
  bounded batches, verify completion, then retire the old key only after
  required backups expire. If a key is compromised, revoke sessions encrypted
  with it and require affected users to sign in again; do not silently discard
  the old key and strand records.
- Put the table in a non-API-exposed schema such as `app_private`. Revoke
  privileges from `anon`, `authenticated`, and `service_role`; do not expose
  the schema through PostgREST. Enable and force RLS, and grant only the
  dedicated runtime database role the required row operations. The runtime
  role must not own the table, have `BYPASSRLS`, run DDL, or access farm,
  marketplace, or finance tables. Keep migration ownership separate.
- On revocation, make the application row unusable in the same local
  transaction. Remove active token ciphertext immediately unless a pending
  provider-revocation job needs it; such a job must retain only encrypted
  credentials and delete them after success or terminal handling.
- Proposed retention: purge token ciphertext as soon as the session is revoked
  or expires; keep only a pseudonymous revocation tombstone for 30 days for
  operational investigation, then delete it. Confirm this duration against
  BroilerOS audit/privacy retention policy before implementation. A scheduled
  cleanup job should remove expired pending callback records and expired
  tombstones as well.
- PostgreSQL backups will contain encrypted active-session tokens. Keep the
  decryption keys outside the database backup boundary and protect backups with
  the provider's backup controls. A point-in-time restore can roll back a
  revocation and resurrect a prior session row. Do not serve authenticated
  traffic after restore until all sessions are invalidated (or an independent,
  non-rollbackable revocation generation is checked); require reauthentication
  if revocation state cannot be proven current.

### 4.3 Bootstrap database access and store choice

Session lookup must occur before a verified user JWT exists. Requiring the
lookup to pass through a user-scoped, RLS-protected Supabase Data API call would
create a circular dependency: the server needs the session to establish the
JWT, but needs the JWT to read the session. Use a narrow backend-only database
connection for the registry, account security state, and trusted admin
membership lookup. After session validation, normal farmer data continues
through the Data API with the user's JWT and RLS.

For this long-running Fastify backend, a dedicated PostgreSQL login role is
appropriate if its grants are limited to the private auth/session objects and
the connection is TLS-protected. Do not use the `postgres` owner, a
`service_role` key, or a connection role with broad table access. Supabase
documents direct PostgreSQL connections for persistent backends; if the host
network is IPv4-only, use the shared **session-mode** pooler where needed, not
the transaction-mode pooler for stateful per-session coordination. Confirm the
hosting network and connection limits at deployment. Store the database
credential only in protected backend configuration.

Maintain a private `account_security` projection keyed by the Supabase user
UUID. It contains only backend-owned account status, the currently verified
email identity and verification timestamp, a pending-email-change state, and
an update/version marker. It is not a user-editable profile and is not exposed
through PostgREST.

- On registration, create the projection as unverified. On verification, use
  the Auth result and a server-side `getUser(jwt)` check to confirm the user
  UUID and non-null provider `email_confirmed_at`, then update the projection
  before issuing a BroilerOS session. If the projection write fails, do not
  establish the app session.
- On email change, record the request as pending. Do not change the projected
  verified address until the provider confirms the new address through the
  dedicated callback; then verify the Auth user and atomically update the
  projection. If Auth reports the current identity as unverified, fail closed
  for private API access until the projection is reconciled.
- Change suspension/disable status only through a trusted backend operation
  that updates this projection and revokes the user's BroilerOS sessions in
  one transaction. Never accept status or verification values from frontend
  profile fields or editable `user_metadata`.
- `getUser(jwt)` calls the Supabase Auth server and returns provider-verified
  user details; it does not query Supabase's internal identity tables directly.
  Use it at login, verification/email-change completion, and reconciliation
  after any authorized out-of-band Auth administration. A restricted,
  server-only reconciliation operation may use
  `supabase.auth.admin.getUserById(userId)` when no live user JWT is available;
  it must not share its privileged client with ordinary Auth or farmer data
  requests. Out-of-band changes must trigger this reconciliation and local
  session revocation; do not make direct Auth Dashboard edits an untracked
  account-status update path. If reconciliation fails, keep the account
  `reconciliation_required` and deny protected access until it succeeds.

Protected requests read the session and this projection through the restricted
database role. The projection is the request-time source for app account status
and verified-email gating; its trusted write paths above keep it current
without querying internal Auth tables on every request.

#### Runtime-role privilege proof (mandatory)

A written GRANT list is not sufficient. Before approving the session-store
design, run privilege tests as the actual dedicated runtime role in local
Supabase and through the selected production connection method in a hosted
non-production project.

- The role is not a table owner, has no `BYPASSRLS`, cannot `SET ROLE` to a
  migration/owner role, has no DDL privileges, and cannot access the
  migration-owned schema.
- Prefer no general table `SELECT`/`UPDATE` grants to the runtime role. Grant
  only `EXECUTE` on narrowly scoped `SECURITY DEFINER` auth/session routines.
  Their owner must be a non-login, non-table-owner role with no `BYPASSRLS`
  and only the required private-object privileges; forced RLS must remain
  effective. Fix each routine's `search_path`, avoid dynamic SQL, and validate
  its caller/operation scope. Functions must return only the matching
  cookie-hash session or data required for an explicitly authorized server
  operation. The runtime role must not be able to assume the function-owner
  role.
- As the runtime role, prove direct reads/writes against farm, house, batch,
  finance, and marketplace tables fail. Prove an ordinary user cannot read or
  revoke another user's session; permitted cross-device, reset, and
  administrative operations must pass only through their separately
  authorized server paths.
- Prove `app_private` and its routines are not exposed through PostgREST and
  direct REST requests cannot read or mutate session, account-security, or
  outbox records.
- Exercise denied and allowed cases with real test rows and the exact role,
  grants, RLS policies, and production connection/pooler mode. Capture
  assertion results without copying credentials or session tokens into logs.
- Before implementation approval, require an independent security review by
  someone other than the function author. Review effective ownership and role
  attributes, fixed `search_path`, schema qualification, PUBLIC and role
  `EXECUTE` grants, input validation, caller authorization, forced-RLS
  behavior, returned data, and negative tests. Record the reviewer and
  evidence; this review and the privilege-test matrix are release gates, not
  optional exercises.

Failure of any boundary test blocks implementation approval. Do not compensate
by granting broad table access, using `service_role`, disabling RLS, or
allowing the runtime role to own protected tables.

| Store | Practical benefits | Operational cost/risks |
|---|---|---|
| PostgreSQL (recommended initially) | Uses the already selected database; durable records, transactions, row-level coordination, and backup/recovery procedures are already part of the platform. No new service. | Auth now depends on database availability for session revocation checks; adds a privileged connection, private schema/role policy, and small writes/reads. Restore procedures must invalidate stale sessions. |
| Redis | Fast TTL lookups and distributed locks; useful if measured request volume or refresh coordination makes PostgreSQL a bottleneck. | New service, credentials, cost, monitoring, failover/persistence policy, and another recovery boundary. Eviction or non-durable state can log out users or make revocation behavior unclear; token encryption is still required. |

Use PostgreSQL first. Introduce Redis only after measured session-store latency,
database load, or availability requirements demonstrate a need and a separate
design is approved.

### 4.4 Refresh-token protocol

1. Validate the active session row and JWT. Refresh only when the verified
   access JWT expires within the configured safety window (proposed: 60
   seconds) or has expired. Do not refresh on every API request.
2. Atomically claim the refresh operation only if the row is still active, not
   revoked, and at the expected token generation. Assign a unique lease-owner
   ID and increment a monotonically increasing fencing value. Persist the
   owner, fence, deadline, and `in_flight` state before contacting Supabase.
3. Configure a hard upper bound for the Supabase request timeout and set the
   lease duration longer than that timeout by a safety margin. Do not hold a
   PostgreSQL transaction or row lock across the network call. Other workers
   wait for the owner to finish and reload the row; they do not submit the
   same refresh token.
4. On success, verify the returned JWT and its required claims. In one local
   transaction, replace the tokens only if the row is still active and
   `revoked_at IS NULL`, the token generation is unchanged, and the lease
   owner, fencing value, state, and deadline still match. Persist the encrypted
   token pair, expiry, provider session ID, and incremented generation, then
   clear the lease. Do not use the new JWT for protected work until commit.
5. If the conditional update affects no active row, the refresh result is
   stale, or logout/revocation won the race, the worker must not update or
   reactivate the session. Do not discard the new credentials: atomically add
   them, encrypted, to the existing or a new restricted revocation-outbox job
   before acknowledging the refresh result. The worker then attempts
   provider-side local revocation with the returned access JWT and removes the
   credential material only after confirmed success. If the outbox write
   fails, keep the credentials only in process memory until a configured hard
   retry deadline and maximum attempt count are reached; both bounds must be
   explicit and tested. Keep the session unusable until the rotated
   credentials are durably persisted or the session is marked
   `reauth_required`. Never write credentials to temporary or other disk
   files, logs, traces, telemetry, or crash reports, and never return them to
   the caller. Clear references and best-effort overwrite mutable buffers
   after success or exhaustion; do not claim guaranteed zeroization for
   managed-runtime string copies.
6. Never allow a worker with an old generation or fence to overwrite newer
   credentials. Logout increments/fences the refresh state while revoking the
   session and queues its currently stored credentials in the same local
   transaction. A successful remote refresh that returns afterward follows
   step 5 and is separately revoked/queued.

An expired lease is not proof that its remote request ended. A new worker may
take over only when durable state proves the prior owner never sent the
request. If the request may have been sent, transition to `outcome_unknown`;
do not issue another refresh with that token while the original request could
still be in flight. If the original owner later returns, accept its result only
if the active-row, owner, fence, generation, and deadline checks still pass.
Otherwise revoke/queue the returned credentials as in step 5. If the owner
cannot return and the outcome remains ambiguous, mark the session
`reauth_required` and require a new sign-in rather than replaying an uncertain
refresh token.

The revocation outbox created by logout must remain durable until provider
revocation succeeds or an operator explicitly resolves a terminal failure.
If the process loses a newly returned token before it can persist it, retain
and retry the pre-existing logout job using its stored credentials, mark the
provider outcome unresolved, and alert operations. BroilerOS remains
unusable; the provider session may remain valid until Supabase revocation is
confirmed, so never report provider logout as successful in this case.

A local PostgreSQL transaction cannot make the remote Supabase refresh and the
local token write one atomic transaction. Supabase Auth does not participate in
PostgreSQL's transaction or two-phase-commit protocol. The remote refresh may
rotate/revoke the old token before the backend can commit the new one. There is
therefore an unavoidable failure window between remote success and local
persistence; the design must fail closed rather than claim exactly-once
behavior.

| Failure | Required behavior |
|---|---|
| PostgreSQL unavailable before lease claim | Do not call Supabase Auth or authorize the request. Return a dependency-unavailable response; preserve the cookie and retry on a later request. |
| Supabase unavailable before a request is sent, or explicit rate limit | Keep the current token pair if known not to have been consumed; release/expire the lease, honor `Retry-After`, and use bounded backoff. A still-valid, locally verifiable access JWT may serve the request while the registry is healthy. Do not refresh-storm. |
| Supabase refresh succeeds but PostgreSQL write fails while session remains active | Keep the returned credentials encrypted in process memory only long enough to retry the same conditional write with bounded backoff. Do not call Supabase again with the old token and do not authorize the request before persistence. If persistence cannot be recovered, revoke/queue the returned credentials, mark the session `reauth_required` when possible, and require a new sign-in. |
| Refresh request times out or its lease expires with an ambiguous outcome | Mark `outcome_unknown`; do not assume the old token is active and do not blindly submit it again. If the original owner returns with a valid result, apply the active-row/fence checks; otherwise mark `reauth_required` and require sign-in. Only permit a documented provider recovery retry if the exact behavior is verified for the deployed Auth version and cannot overlap an in-flight request. |
| Process dies after remote success but before token commit | On lease recovery, mark the session `reauth_required`, fence the attempt, and never replay the old refresh token. Queue its still-stored credentials for best-effort provider revocation, require a new sign-in, and emit a redacted operational event. If provider revocation cannot be completed, alert operations; the provider session may remain active even though BroilerOS access is denied. |
| Supabase Auth is temporarily unavailable but the current JWT is valid | Continue only if PostgreSQL confirms the session is active and the cached Supabase signing key verifies signature, issuer, audience, subject, session ID, and expiry. Do not refresh. Once refresh is required, return dependency-unavailable and retry later. |
| PostgreSQL is unavailable during validation | Fail closed because revocation, account status, and expiry cannot be checked. Return dependency-unavailable, not a false “bad credentials” response. |
| Supabase reports an invalid/revoked refresh token | Mark the BroilerOS session unusable and require sign-in. Never retry indefinitely. |

The credential-memory retry is not durable recovery: a process restart may
lose newly rotated credentials. After restart, mark the session unusable,
never replay the old refresh token, and follow the process-crash recovery path
above. The session remains unusable until new credentials have been durably
stored and all active-state, generation, owner, and fencing checks pass.

Supabase documents single-use refresh tokens and a default 10-second reuse
interval; misuse outside its documented exceptions can terminate a provider
session. BroilerOS must not treat that interval as permission for overlapping
refresh requests. The unique owner, fencing value, active-state compare-and-swap,
explicit ambiguous state, and reauthentication fallback prevent stale-token
reuse from becoming an unbounded retry loop.

The operational event records only a non-secret event type, timestamp,
pseudonymous session reference, token generation/fence, and outcome code. Never
log cookie values, access/refresh tokens, recovery credentials, or token hashes.
If the encrypted revocation outbox cannot confirm provider revocation, page or
otherwise alert the designated operator and retain the encrypted job for
resolution; do not claim the provider session was revoked.

### 4.5 Natural session expiry and provider revocation

The 90-day inactivity deadline and 180-day absolute deadline expire a
BroilerOS session even if Supabase still considers its provider session active.
Supabase timeout settings are enforced on refresh rather than by a scheduled
provider-side revocation, so BroilerOS must clean up both states:

The local application deadline is authoritative for BroilerOS: once due, the
session is denied even if cleanup or Supabase revocation is unavailable.
Provider revocation is a separate outcome and is **not guaranteed** until the
provider confirms success. Operational status and user-facing results must
distinguish `application_session_expired` from provider revocation pending,
confirmed, or terminally unresolved. Never report provider logout/revocation
as successful based only on local expiry or outbox enqueue.

- Every protected request compares deadlines using the database clock before
  authorization. If a session is due, deny the request immediately and
  transactionally transition it from active to `expired`, fence any refresh
  lease, and enqueue its encrypted provider credentials for explicit local
  provider-session revocation. The same transaction must preserve the
  outbox's credential copy before clearing active-session ciphertext. If that
  transaction fails, keep denying the request from the deadline check and
  retry/alert; never treat the row as active because cleanup failed.
- A background sweeper must find sessions whose inactivity or absolute
  deadline has passed even when no further request arrives. It claims rows in
  bounded batches, then atomically marks each expired and queues the encrypted
  credentials. The sweep cadence must be bounded, monitored, and tested; a
  delayed sweep must never make an expired row usable because request-time
  deadline checks remain authoritative.
- The revocation worker uses explicit local scope and retries transient
  provider failures with bounded exponential backoff, using the deployed
  server-side Auth API (for example,
  `supabase.auth.admin.signOut(storedAccessJwt, 'local')`). Do not refresh a
  provider session merely to continue application access after its BroilerOS
  session expired. If the Auth API requires a fresh credential for revocation,
  verify the supported revocation procedure for the deployed Auth version
  before implementation.
- Keep outbox credentials encrypted and retained until provider revocation is
  confirmed or documented terminal handling is approved and recorded. A retry
  limit alone is not success: unresolved jobs alert operations and remain
  encrypted until an operator resolves them. Delete the outbox credential copy
  after success/terminal resolution; the application session remains expired
  and unusable in all cases.
- Expiry fences in-flight refresh work. A late successful refresh cannot
  reactivate the row and must follow the refresh/revocation-race handling in
  section 4.4.

Add tests for both inactivity and absolute expiry, including a request arriving
at the boundary, a dormant session discovered only by the sweeper, provider
revocation retry/terminal handling, and refresh racing natural expiry.

### 4.6 JWT signing keys and verification

**Production requirement:** configure the hosted Supabase project to use an
asymmetric signing key, preferably ES256, before production authentication is
enabled. The repository has no hosted project linked, so this is a deployment
requirement, not a setting verified or changed by this plan. Do not rely on the
legacy shared JWT secret for local BFF verification.

For ES256 user access tokens, the backend will use a pinned, maintained JWT
verification library such as `jose` with the project-specific JWKS endpoint:
`https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`. Derive the
expected issuer and JWKS URL from trusted server configuration, not from an
unverified token's `iss`. Require TLS, allow only ES256, match `kid` to a
trusted key whose algorithm and key type are expected, and never select a
verification algorithm based only on the token header.

- Cache only the configured project's public JWKS for no longer than the
  documented ten-minute edge-cache interval. On an unknown `kid`, perform one
  bounded JWKS refresh and retry verification once; reject if no trusted key
  matches.
- For planned key rotation, publish/activate the new key, verify the backend
  recognizes it, and keep the prior key only while still advertised and needed
  for valid tokens. Supabase recommends allowing at least 20 minutes for
  standby-key creation or previously used-key revocation because of endpoint
  caching. Purge the backend JWKS cache as part of the rotation procedure.
- For emergency key revocation, stop accepting the affected key, purge local
  caches, and pause authenticated traffic or require a provider `getUser(jwt)`
  check until revocation is confirmed. Do not continue indefinitely with a
  stale cached key.
- If JWKS discovery is temporarily unavailable, use a previously retrieved,
  non-revoked key only while its cache is within the bounded ten-minute age.
  If the cache expires, the key is unknown, or revocation is suspected, fail
  closed with a dependency-unavailable response; never fall back to trusting
  decoded JWT claims or a locally stored legacy signing secret.
- If local development or a test project still uses legacy HS256, verify
  through the Auth server using `getUser(jwt)`; if Auth is unavailable, deny
  the request. Do not copy the shared secret into the backend. Production
  rollout is blocked until asymmetric signing and the exact hosted JWKS
  behavior have been tested.

For every protected request, require a valid signature and the expected
`alg=ES256`, trusted `kid`, exact configured `iss`, expected `aud` (normally
`authenticated`), unexpired `exp`, valid `nbf` when present, nonempty `sub`,
and `session_id`. Require `sub` to equal the registry `user_id` and
`session_id` to equal the recorded provider session ID. Check `role` is
`authenticated`; privileged admin routes additionally require `aal2` and a
trusted active admin membership. Reject malformed, missing, mismatched, or
unsupported required claims. A valid provider signature does not override a
revoked BroilerOS session.

### 4.7 Disable independent client refresh and persistence

Every server-side Supabase client must explicitly use
`persistSession: false`, `autoRefreshToken: false`, and
`detectSessionInUrl: false` in its Auth options. Do not attach a storage
adapter, start an auth refresh timer, or share a mutable session-bearing client
across requests. Login and verification may hold the returned provider session
in memory only long enough to encrypt and persist it in the registry. Normal
farmer Data API clients are request-scoped and use the already validated JWT;
they must not silently obtain or refresh a session.

The refresh coordinator in section 4.4 is the sole code path permitted to call
Supabase `refreshSession`. Add a test proving no background or client-library
refresh occurs outside a claimed lease, including while the process is idle.

### 4.8 Database-restore recovery procedure

A restored database is not safe for authenticated traffic merely because it
accepts connections. Any point-in-time restore may resurrect sessions or roll
back revocations. The recovery procedure must run before auth traffic resumes:

1. Before the restore begins, the designated database/on-call operator
   declares the restore event and places the API ingress in maintenance mode.
   Drain or pause every Fastify instance and refresh/revocation worker;
   database unavailability or maintenance state must fail closed.
2. After the restore is accepted, run a reviewed recovery operation using the
   restricted recovery role. In one transaction set a shared auth-recovery
   gate to `maintenance`, increment its generation, and fence active refresh
   leases. This immediately denies all old sessions because every protected
   request checks the gate and compares the session's captured generation.
3. While the gate remains in maintenance, mark all old-generation sessions
   revoked and queue retained provider credentials for best-effort revocation.
   Do not clear credentials needed by the durable encrypted outbox. This may
   run in bounded batches because the generation gate already denies access.
4. Verify in PostgreSQL that no active application sessions remain, every
   session has an obsolete generation or revoked status, all refresh leases
   are fenced, and pending provider-revocation jobs are encrypted and
   accounted for. If this operation or verification fails, keep the API in
   maintenance and retry or restore again; do not serve authenticated traffic.
5. Restart or roll every backend instance and worker. Each must read the
   shared recovery generation and gate from PostgreSQL; no instance may rely
   on cached pre-restore session state. Probe every instance and verify that
   old cookies are rejected and authentication remains disabled while the
   gate is `maintenance`.
6. The incident commander or designated database owner may declare recovery
   complete only after the database operator's evidence is reviewed and every
   instance passes the probes. Then clear the shared gate to `ready`; every
   protected request checks it without caching. If clearing it or any instance
   check fails, keep maintenance enabled.
7. Require fresh BroilerOS sign-in for every user. Provider-side revocation is
   attempted from the durable outbox and failures are audited, but it does not
   delay or weaken local session invalidation. Do not reactivate restored
   sessions to recover access.

## 5. Proposed flows, callbacks, and revocation

Endpoint names below are proposed; align them with existing API versioning
conventions before implementation. Authentication, callback, and session
responses use `Cache-Control: no-store`; provider tokens never appear in JSON.

| Flow | Required behavior |
|---|---|
| `POST /api/v1/auth/register` | Validate email/password/profile input; call Supabase Auth sign-up; return a generic “check your email” response. Ignore or reject client-supplied roles/privileges. No private-data session until verified email and active profile. |
| Verification callback | Stage the email token hash on the server on GET, redirect to a clean same-origin confirmation page, and consume it only on an explicit same-origin POST after a user action. On successful verification, establish the opaque BFF session. |
| `POST /api/v1/auth/login` | Call Supabase email/password sign-in; require verified email and active account; create a separate per-device server session and rotate the opaque cookie ID. Return only safe profile data. |
| `GET /api/v1/auth/session` | Return minimal safe identity and permission summaries. Return unauthenticated when the cookie or server-side session is absent, expired, revoked, or unverifiable. |
| `POST /api/v1/auth/logout` | Require CSRF protection; revoke only the current BroilerOS session first, attempt Supabase provider revocation with local scope, and clear the cookie. |
| `POST /api/v1/auth/password/recovery` | Use Supabase email recovery; return the same generic response for known and unknown accounts; rate-limit requests. |
| Recovery callback and password update | Stage the recovery token on GET; consume only on explicit POST; verify with Supabase; update the password; then revoke BroilerOS sessions only after confirmed success. A definitive update failure preserves sessions. Do not implement until ambiguous update and local-revocation failure recovery are specified. |
| Device management | Revoke only the selected BroilerOS session and then attempt provider revocation for that session. Never use global scope for a single-device action. |
| Admin invitation | Keep invitation and role grant server-controlled, single-use, bound to the intended verified identity, and blocked from public registration. Require TOTP enrollment and verification before admin access is enabled. No admin functionality is implemented by this plan. |

Use the Supabase Auth publishable key for ordinary server-side Auth and
user-scoped Data API calls. Do not use a secret/service-role key for ordinary
farmer sign-in or data queries. If an Auth Admin API is needed for a specific
revocation operation, isolate it in a server-only component and never use that
client for normal RLS-governed data access. Do not add a `password_hash` column
or duplicate Supabase Auth credentials. A profile row, if needed, keys to
`auth.users.id`; roles and permissions remain in trusted application state,
not editable `user_metadata`.

### 5.1 Link-scanner-safe verification and recovery callbacks

Supabase's usual callback examples verify the token hash in a GET route. That
can let an email security scanner consume a one-time link before the farmer
opens it. BroilerOS must not call `verifyOtp` from a callback GET.

1. Supabase email templates link to fixed, exact allowlisted BroilerOS callback
   URLs. Do not accept an arbitrary `redirect_to`, `next`, host, or callback
   URL from the request. Map a small server-defined destination value to
   same-origin paths only.
2. The callback GET validates the expected flow and token-hash shape, stores
   the token hash encrypted in a short-lived, one-use pending-action record,
   and issues a new random opaque pending-action cookie. It does **not** call
   Supabase Auth or consume the token.
3. Return a 303 redirect to a clean confirmation/recovery URL with no token
   hash or other credential in the query string. The clean page presents a
   simple server-rendered form. A deliberate user POST, protected by a
   pending-action/CSRF nonce, retrieves and consumes the pending record and
   only then calls `verifyOtp`.
4. The GET remains harmless if a link scanner follows it or repeats it. If
   deployment testing finds scanners that automatically submit forms, use a
   user-entered OTP/manual confirmation step rather than auto-submitting the
   credential.
5. After success or failure, redirect to a clean same-origin page and expire
   the pending cookie. Do not reflect untrusted query parameters into HTML or
   `Location` headers.

The incoming email URL necessarily contains a one-time token hash. Redact
callback query strings from Fastify, reverse-proxy, CDN, error-reporting, and
tracing logs. Send `Cache-Control: no-store` and `Referrer-Policy:
no-referrer`; use a restrictive Content Security Policy and no third-party
scripts, fonts, analytics, pixels, or embeds on callback pages. The token hash
must never be included in HTML, client-side JavaScript, response JSON, or
referrer headers. The server-side pending record has a short expiry (proposed
10 minutes), is bound to the browser's opaque pending-action cookie, and is
deleted after one use or expiry.

Use distinct server routes and Supabase token types for signup confirmation,
recovery, email change, and invitation acceptance. Do not allow a request to
change the token type. Test each flow independently, including: scanner GET
followed by a real user click; repeated GET; wrong type; expired and replayed
tokens; safe redirect handling; query removal; and log/response/referrer
redaction.

### 5.2 BroilerOS and Supabase provider revocation are separate

Supabase JavaScript sign-out scopes are `local`, `global`, and `others`.
`supabase.auth.signOut({ scope })` acts on the session held by that client;
the default scope is `global`. The server-side
`supabase.auth.admin.signOut(jwt, scope)` API takes a valid logged-in JWT and
an explicit scope, allowing the backend to target the provider session whose
JWT it holds:

- `local` revokes the current provider session, leaving other devices alone.
  The client clears local state first and makes a best-effort server request.
  If that request fails, an error is returned and Supabase may retain the
  refresh token.
- `global` invalidates all provider sessions server-side first. A server or
  network failure is returned; the client does not clear local state. Supabase
  treats 401, 403, or 404 as successful sign-out.
- `others` invalidates other sessions and keeps the current provider session;
  errors are returned if the server request fails.
- Revoking refresh tokens does not revoke already-issued access JWTs before
  their `exp` time.

For every operation below, **first** commit BroilerOS revocation in PostgreSQL.
That makes the application cookie unusable immediately, regardless of provider
API success or the remaining access-JWT lifetime. Then attempt provider
revocation using the target session's server-held JWT and explicit scope. Keep
any needed encrypted provider credential in a durable retry/outbox record;
delete it after provider success or terminal handling. A provider failure must
never reactivate the BroilerOS session.

The table defines safe semantics for these operations; it does not approve
exposing every operation in the product UI. Current-device logout and
revocation of existing BroilerOS sessions after a **successful** password reset
are adopted requirements. Revoking sessions before attempting the password
update is a separate, unapproved security/UX choice. Selected-device
revocation and logout-all remain subject to the device-management decision
below.

| Operation | BroilerOS action | Supabase action |
|---|---|---|
| Current-device logout | Revoke only the current registry row; clear its active token ciphertext and cookie after safely queuing any retry. | Attempt `supabase.auth.admin.signOut(currentSessionJwt, 'local')`, or `supabase.auth.signOut({ scope: 'local' })` on that session's server-held client. |
| Revoke another device | Verify the target belongs to the current user; revoke only that row immediately. | Attempt `supabase.auth.admin.signOut(targetSessionJwt, 'local')`; never use the caller's JWT. |
| Log out all devices | In one local transaction, revoke every active row for the user and make account session generation unusable. | Attempt `supabase.auth.admin.signOut(validSessionJwt, 'global')`; do not rely on a default scope. |
| Password reset | Adopted order: after Supabase confirms the password update, revoke every BroilerOS session and require fresh sign-in. A definitive update failure preserves existing sessions. Recovery for an ambiguous update or failed local revocation remains an implementation gate. | After confirmed password update, attempt provider revocation using an explicit scope; track provider failure separately from local denial. |
| Account suspension | Mark account disabled and revoke all its BroilerOS sessions in one local transaction. | Attempt global provider revocation. Keep local denial authoritative if it fails. |

Provider revocation failures are recorded without tokens in logs, retried with
bounded exponential backoff, and surfaced to operations if still unresolved.
The local session remains denied. If the provider is unavailable, the
server-held credentials may remain encrypted in the restricted outbox for
retry; apply the retention rule and alert rather than silently dropping the
failure.

### 5.3 Password-reset sequence and partial failures

The adopted product requirement is to revoke existing sessions after a
successful password reset and require a fresh sign-in. A definitive failed
password update must not, under the adopted requirement, automatically revoke
existing BroilerOS sessions. The pre-update revocation sequence described
below is a **separate, unapproved security-first proposal** and must not be
implemented unless the owner explicitly approves its user-visible consequence.

1. A callback GET stages the recovery token without consuming it. The explicit
   POST retrieves it from the server-side pending record and calls Supabase
   `verifyOtp` with the fixed recovery type. Keep the resulting recovery
   credential only in a short-lived backend recovery context; do not create an
   ordinary app session or return provider tokens to the browser.
2. Use the verified recovery session to update the Supabase password. Never
   store or log the new password or recovery credential.
3. Only after Supabase confirms the password update succeeded, transactionally
   revoke every BroilerOS session and queue its encrypted provider credentials
   for provider revocation. Do not revoke them for a definitive password
   update failure.
4. Attempt Supabase provider-side revocation using the explicitly selected
   scope and a valid server-held credential. Supabase may already have
   invalidated some sessions after a security-sensitive password change;
   treat documented 401/403/404 responses as success only where the selected
   API documents that behavior. Other failures remain pending in the
   encrypted outbox and must be reported separately from local revocation.
5. Require a fresh email/password sign-in. Do not turn the recovery context
   into an authenticated farmer session.

For an ambiguous Supabase password-update outcome, do not reuse the one-time
recovery credential blindly. Set a private `reset_pending` state and deny
protected requests until a trusted Auth check determines whether the password
changed. If it succeeded, revoke all BroilerOS sessions; if it definitively
failed, clear `reset_pending` and preserve the existing sessions. The exact
recovery mechanism and behavior when the password change succeeds but the
local revocation transaction fails remain an owner approval gate. Until that
gate is resolved, do not implement password reset. Never restore or reactivate
sessions already revoked by an explicitly approved policy.

The pre-update alternative, if later approved, must be separately tested:
first commit local revocation and queue provider credentials, then update the
password. A rejected update would still log out every device. Do not treat
that alternative as the default or as necessary to satisfy the adopted
post-success revocation requirement.

## 6. Cookie, CORS, CSRF, rate limits, and frontend boundary

- Decide and document the exact development and production frontend/API origins
  first. Configure credentialed CORS for explicit origins only; never combine
  credentials with a wildcard origin. CORS is not CSRF protection.
- Prefer a same-site production frontend/API domain. If deployment requires
  cross-site cookies, review `SameSite=None; Secure`, browser third-party-cookie
  restrictions, and deployment behavior before relying on it.
- Require a session-bound CSRF token on every state-changing cookie-authenticated
  request. Validate `Origin` (and appropriate `Referer` fallback) against the
  allowlist. Evaluate `@fastify/csrf-protection` with the selected session
  storage; its own documentation leaves the security configuration and
  validation to the application.
- Rate-limit registration, sign-in, email verification resend, recovery,
  invitation acceptance, and session-management operations. Use a shared
  production store if the backend can run on multiple instances; a per-process
  in-memory limiter is not a global limit.
- Add an auth provider and API client at the existing frontend seam. Requests
  include cookies and CSRF headers, but React never initializes a Supabase
  client or receives provider tokens. Replace demo adapters only through
  explicit configuration; never fall back to demo data in production.
- Frontend guards improve navigation only. Fastify must deny unauthenticated,
  unverified, disabled, or unauthorized requests independently.

### 6.1 Protected-request validation and activity

For every protected API request, Fastify must perform these checks in order:

1. Parse the expected cookie format and hash its opaque identifier. Read the
   shared auth-recovery gate, matching session row, and account-security
   projection from the restricted PostgreSQL connection. Reject while the
   gate is not `ready`, if the row's captured recovery generation is stale, or
   if the session row is missing.
2. Reject a revoked, pending-revocation, `reauth_required`, or otherwise
   inactive session. Check the 90-day inactivity deadline and 180-day absolute
   expiry using server time before updating activity. Do not use the cookie's
   `Expires` value or a client clock as authority.
3. Check account status (active, not suspended/disabled) and the currently
   verified email identity from the private `account_security` projection.
   Reject unverified or pending-reconciliation accounts before accessing
   private farm data. Never use frontend profile values or editable metadata.
4. Decrypt the provider credentials using the row's key version and authenticated
   context. If the access JWT is expired or within the configured refresh
   buffer, run the serialized refresh protocol and persist it first.
5. Verify the access JWT signature and time claims (`iss`, `aud`, `nbf`, `exp`)
   through the pinned Supabase-supported validation method/JWKS. Require JWT
   `sub` to equal the registry's `user_id`, and `session_id` to equal the
   registry's `provider_session_id`. A decoded-but-unverified JWT is never
   sufficient.
6. Build a trusted request actor from verified identity, active account state,
   session ID, and server-resolved permissions. Do not read authority from
   request fields or editable user metadata. Admin routes additionally require
   active admin membership and verified `aal2` when MFA is enabled/required.
7. Create a request-scoped Supabase client carrying that user's verified JWT.
   Normal farmer queries use the Data API and PostgreSQL RLS. Never share a
   mutable user session client across requests.

The registry row and account-security state must be checked on every
authenticated request so a revocation or suspension takes effect immediately
across backend instances. Do not keep an authoritative in-memory session cache.
The access JWT may remain cryptographically valid at Supabase until expiry after
provider revocation, but the BFF must not use it after its local row is revoked.

**Qualifying activity:** a request to a protected application route counts only
after the session, account, and route-level authorization checks succeed.
Health checks, public auth endpoints, static files, CORS preflights, failed
authentication, rate-limited requests, and forbidden requests do not extend
inactivity. Update `last_seen_at` at most once per session per five minutes
using an atomic conditional update; force an update on login and security
state transitions. This avoids a write per API request and bounds any
coalescing-related early expiry by five minutes. Confirm that this tolerance is
acceptable when the 90-day policy is finalized.

## 7. Administrator security recommendation

Require TOTP MFA before initial administrator access. Supabase documents
TOTP enrollment, challenge, and verification that upgrades a session from
`aal1` to `aal2`; the backend must retain the Supabase session and perform the
provider calls while the PWA submits only the one-time TOTP code. Enrollment
may display a QR code/shared TOTP secret to the intended administrator once;
serve it over TLS with `no-store`, never log it, and do not load third-party
scripts on that page.

- Administrator invitation is not public registration. An authorized inviter
  creates a single-use invitation bound to a normalized email and a permitted
  role. The invited identity must verify that email and complete TOTP
  enrollment/challenge before its trusted membership becomes active.
- Roles/permissions are stored in protected application records and resolved
  by the backend on every admin request. Reject role fields from signup,
  profile updates, `user_metadata`, and ordinary farmer APIs. Audit invitation,
  acceptance, factor changes, role grants/revocations, and recovery.
- Require `aal2` for every privileged API. A password-only `aal1` session may
  reach only the restricted MFA setup/recovery flow, not admin data or actions.
- Do not allow a password-only flow or user-editable metadata to remove or
  bypass a verified factor. Keep one or more independently enrolled factors
  only if the product approves the additional device exposure.
- Proposed lost-device recovery: immediately suspend admin access and revoke
  all BroilerOS sessions; verify identity out of band; require a second
  authorized owner/operator to approve factor reset where available; remove
  the lost factor through a trusted server-side procedure; require new TOTP
  enrollment and fresh sign-in; record an immutable audit event. No email-only
  self-service MFA bypass. Approve the sole-owner/break-glass procedure before
  enabling administrator access.

Do not implement administrator routes, invitations, MFA, or recovery operations
as part of this documentation task.

## 8. Documentation reconciliation

The adopted account lifecycle and opaque-cookie architecture are described in
the [backend flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md). The older account
policy statements in the security architecture and database workflow must
match those adopted requirements: farmer self-registration, invitation-only
administrators, mandatory email verification before private farm APIs,
email-only recovery, post-success password-reset revocation, and the adopted
24-hour email-token target. The effective local and hosted link expiry remains
unverified; documentation must not claim Supabase currently enforces 24 hours.

Supabase Auth owns password storage, hashing, and verification. The security
and database documents must not recommend application-side Argon2id for this
selected provider or introduce a parallel password system.

The selected session boundary is a random opaque browser cookie plus a private,
durable BroilerOS session registry holding encrypted provider credentials.
References to a cookie-backed Supabase adapter must not imply that provider
tokens are stored in browser cookies or that a tested adapter exists. Refresh,
expiry, and revocation are coordinated through the registry; browser storage
never contains provider tokens.

The targeted policy, password-ownership, and session-design passages have
been reconciled in the linked documents and recorded in the implementation
log. These documentation updates do not configure Supabase or implement
authentication; the listed runtime checks and approval gates remain open.

## 9. Implementation sequence and exit criteria

The stages below are ordered release gates, not claims of completed work.
Record each stage's review evidence and unresolved failures before starting the
next dependent stage. Do not begin private farmer modules or enable production
authentication while an applicable gate remains open.

| Stage | Scope and deliverables | Required verification/evidence | Stop condition |
|---|---|---|---|
| 1. Owner decisions and policy baseline | Resolve or explicitly retain every applicable approval gate in section 10; record the adopted behavior, the owner decision, and the still-open items. Keep implementation status separate from planning status. | Approved decision record; consistent Phase 4, backend-flow, security, database, roadmap, map, and log wording. | Any required product or deployment decision is silently assumed, contradictory, or unrecorded. |
| 2. Threat model and dependency selection | Revalidate this plan against the implementation design; select exact Supabase/Fastify/JWT/crypto dependencies and compatible versions; define secret/configuration requirements without exposing values. | Pinned manifest and lockfile review; supported Node/Fastify compatibility evidence; updated threat and data-flow review. | Any component introduces browser-readable provider tokens, independent refresh, unreviewed privilege elevation, or a parallel password store. |
| 3. Minimal auth/session prototype | In an isolated test slice, prove Supabase signup/login, callback handoff, opaque cookie issuance, server-side token persistence, CSRF, logout, and serialized refresh with concurrent requests. | Automated tests show browser-visible cookies are opaque, tokens never reach browser storage/responses, and only the coordinator refreshes. | Any token-bearing browser cookie, refresh race, unsafe callback, or unbounded retry is observed. |
| 4. Data model and migration review | Design only required profile linkage, private session/account-security/outbox records, and approved membership/invitation records. Document ownership, encryption, key versioning, RLS, grants, retention, restore behavior, and migration rollback/forward-fix. | Independent schema/security review; clean local reset and upgrade-path evidence; no placeholder tables or seeded identities. | Schema or grants expose private auth records or make revocation/restore semantics untestable. |
| 5. Runtime database privilege proof | Implement the narrow runtime role and reviewed `SECURITY DEFINER` routines only after the design is approved. Verify owner, fixed `search_path`, grants, input validation, caller authorization, forced RLS, and returned data. | Full negative/positive privilege matrix passes as the actual role in local Supabase and through the selected hosted non-production connection; independent security review is recorded. | Any unrelated-data, DDL, migration-schema, RLS-bypass, PostgREST, or unauthorized cross-user access succeeds; no broad grants as a workaround. |
| 6. Encryption and recovery operations | Implement token encryption/key versions, protected key delivery/rotation, encrypted revocation outbox, shared recovery gate/generation, restore runbook, and alerting. | Key-rotation and restore drills; process-restart tests; credential redaction checks; every backend instance denies old sessions until recovery is cleared. | Keys or credentials enter logs/disk, restore can serve stale sessions, or failed provider revocation is reported as success. |
| 7. Auth configuration and email-flow verification | Configure only approved local and hosted non-production settings. Inspect the effective expiry and run section 3.2 tests separately for confirmation, recovery, email changes, and invitations; validate callback allowlists and scanner-safe GET/POST behavior. | Recorded versions, effective settings, and before/after-boundary evidence for every flow; no token/hash in logs, pages, URLs after redirect, or referrers. | Runtime behavior is unknown or inconsistent with the adopted requirement and the discrepancy has no owner decision. |
| 8. Registration and verified-account projection | Implement farmer self-registration, invitation-only admin boundary, trusted account-security projection, email verification, and verified-email gating. Update the projection only from trusted Auth results/reconciliation. | Direct API tests deny unverified/disabled/pending-reconciliation users; public registration cannot grant privileges; projection failure does not issue a session. | Frontend profile fields or editable metadata can assert verification, status, or role. |
| 9. Login, opaque sessions, and protected-request validation | Implement login, cookie issuance/rotation, session inspection, per-request DB/account checks, required JWT claims/signature, request-scoped user JWT client, CSRF/CORS, rate limits, and no-store behavior. | Tests cover claim mismatch, expiry, revoked state, account suspension, origins, CSRF, cache behavior, cookie flags, and RLS identity isolation. | Any protected operation relies only on the cookie, decoded claims, UI guards, or cached authoritative session state. |
| 10. Serialized refresh and race handling | Implement the unique lease owner, fencing/version, bounded timeout/lease, active-row compare-and-swap, ambiguous-outcome path, encrypted late-credential revocation, and bounded in-memory persistence retry. Disable client auto-refresh and persistence. | Concurrent requests across instances; refresh-versus-revoke/logout/expiry interleavings; expired lease and process-crash tests; no old-token replay; safe event and alert evidence. | A second remote refresh can overlap an in-flight call, a revoked row can be updated, or uncertain credentials permit access. |
| 11. Expiry, logout, and provider revocation | Implement current-device logout, 90-day inactivity and 180-day absolute enforcement, sweeper/outbox retries, and any separately approved device-management controls. Keep local denial distinct from provider revocation status. | Boundary and dormant-session sweeper tests; encrypted outbox durability/backoff/terminal handling; all provider results distinguish pending, confirmed, and unresolved. | A provider failure restores BroilerOS access, or the UI/operations reports provider revocation before confirmation. |
| 12. Password recovery and reset | Implement generic email recovery and scanner-safe callback. Change password first; revoke BroilerOS sessions only after confirmed success. Preserve sessions on definitive update failure. Resolve ambiguous provider outcome and failed local revocation before enabling the flow. | Tests for success, definitive failure, ambiguous response, local transaction failure, replay, and fresh sign-in; explicit scopes and provider-revocation results are audited. | Pre-update revocation is introduced without owner approval, or a successful remote reset can leave access/session state ambiguous without a fail-closed recovery. |
| 13. Frontend auth integration and administrator gate | Connect existing frontend seams to the BFF, add auth state and navigation guards, and avoid demo fallback in production. Add admin invitation/TOTP only after permissions and recovery gates are approved. | Browser tests confirm no direct Supabase session/token access; admin endpoints deny `aal1` and unapproved roles; accessibility and session-expiry UX pass. | Admin access is enabled before permission/MFA recovery approval, or frontend state is treated as authorization. |
| 14. Hosted non-production release rehearsal | Run the complete acceptance suite against the selected hosted non-production project and exact connection method; rehearse restore, key rotation, incident alerting, deploy/rollback, and per-instance recovery checks. Obtain release sign-offs before production. | Signed test/privilege/security evidence, monitoring/ownership/rollback readiness, and explicit production approval; production ES256/JWKS behavior verified. | Any release gate fails, evidence is missing, hosted behavior differs without resolution, or production origins/plan/keys remain unapproved. |

Phase 4 is complete only when tests demonstrate:

- Verified and unverified signup behavior; an unverified user is denied by
  direct API calls as well as by the UI.
- The approved email-token expiry for verification, recovery, email changes,
  and invitations; callback safety; session establishment; and
  email-change verification.
- Expiry inspection and before/after-boundary tests pass independently in
  local and hosted non-production Auth for every flow; runtime results agree
  with recorded configuration or the discrepancy is resolved.
- Correct sign-in, recovery, generic recovery response, reset, logout, and
  session revocation behavior.
- Password-reset tests exercise the adopted post-success revocation order,
  preserve sessions after a definitive failed update, and cover ambiguous
  responses and local-revocation failures; do not test or ship the
  unapproved pre-update logout behavior.
- Browser cookies contain only an opaque identifier; response bodies, browser
  storage, logs, and URLs contain no Supabase access/refresh tokens.
- Cookie flags, explicit credentialed CORS, CSRF rejection, rate limiting, and
  no shared caching of auth responses.
- Correct 90-day rolling inactivity and 180-day absolute expiry boundaries,
  including parallel requests and token refresh/rotation.
- Natural expiry denies sessions at the deadline, queues encrypted provider
  credentials transactionally, retries local provider revocation, and never
  restores BroilerOS access when provider revocation fails.
- A refresh-versus-logout/revoke race cannot update a revoked row; newly
  issued credentials are revoked or durably queued encrypted, and a test
  covers the remote-success/local-revocation interleaving.
- An expired lease cannot trigger a second request while the first may be in
  flight; ambiguous outcomes do not replay a token and require reauthentication.
- Process-restart recovery marks uncertain sessions unusable, does not replay
  old refresh tokens, records a redacted operational event, and alerts on
  unresolved provider revocation.
- No Supabase client refreshes or persists sessions outside the fenced refresh
  coordinator.
- Production JWTs use the approved asymmetric key and validate signature,
  issuer, audience, subject, `session_id`, expiry, and required assurance
  claims. Test key rotation, unknown `kid`, JWKS outage/cache expiry, and
  emergency revocation behavior.
- Restore drills keep auth in maintenance until the recovery generation is
  advanced, all prior sessions are invalidated, and every backend instance
  passes the recovery probes.
- Verification, email-change, suspension, and out-of-band reconciliation update
  the private account-security projection only from trusted backend/Auth
  results; client metadata cannot change it.
- The dedicated database role passes every local and hosted privilege test:
  no unrelated data access, DDL, migration-schema access, RLS bypass, PostgREST
  exposure, or unauthorized cross-user session access.
- Separate-device sessions and revocation, disabled-account denial, and no
  privilege escalation through public registration or editable metadata.
- Current-device logout, another-device revoke, global logout, reset, and
  suspension immediately deny the BroilerOS session even if a provider JWT
  remains unexpired; provider revocation failures are retried and audited.
- Email link scanner GET requests do not consume tokens; callback query
  credentials are removed before the user confirmation action, and no
  third-party page resources receive them.
- Admin routes reject password-only `aal1` sessions; enrollment, TOTP verify,
  recovery, factor removal, and role escalation tests pass.
- RLS integration tests using ordinary user-scoped JWTs; service-role code is
  limited to reviewed privileged operations.

## 10. Approval gates before implementation

The status labels distinguish owner choices from work that must be verified
before release. An item marked **OPEN** is not approved by appearing in this
plan; do not infer a choice or implement the gated behavior.

| Gate | Status | Decision/evidence still required | Consequence while open |
|---|---|---|---|
| 1. Email expiry | **OPEN — owner choice; 24 hours remains adopted, not runtime-verified.** | After the local and hosted non-production checks in section 3.2, choose to retain 24 hours, change to one hour, or leave the final choice undecided. Record effective values per flow. No local auth value or hosted project is currently available. | Preserve 24 hours as the documented target; do not claim Supabase enforces it or ship email flows with unknown/mismatched behavior. |
| 2. Session-store operations | **OPEN — design proposal and test evidence require approval.** | Approve the PostgreSQL runtime role/direct connection or selected alternative; five-minute activity coalescing; 30-day tombstone retention; encrypted outbox terminal handling; restore invalidation runbook; and actual production connection mode. Pass the local and hosted privilege matrix plus independent review of `SECURITY DEFINER` routines. | Do not implement the private session store or enable auth until the role boundary and operational policies are approved and proven. |
| 3. JWT signing | **OPEN — production deployment prerequisite, not configured.** | Configure hosted production for asymmetric signing, preferably ES256; verify JWKS discovery, cache, rotation, emergency revocation, required claims, and outage behavior using the actual project. | No production auth. Do not assume local signing configuration proves hosted behavior. |
| 4. Hosting | **OPEN — deployment choices not selected.** | Confirm frontend/API origins, hosted Supabase plan, database connection mode/network reachability, and provider timeout-control availability; explicitly accept the BroilerOS registry as the application-session authority. | Do not finalize cookie/CORS deployment settings or claim hosted session-timeout behavior. |
| 5. Administrator security | **OPEN — owner approval required.** | Approve role/permission matrix, mandatory TOTP before admin access, invitation authority, and sole-owner/break-glass lost-factor recovery. | Do not enable administrator membership, routes, invitations, or access. |
| 6. Device management | **OPEN — product scope undecided.** | Current-device logout is adopted. Decide whether to offer selected-device revocation and logout-all; approve the minimal device metadata exposed in any UI. | Implement current-device logout only; do not expose unapproved device operations or collect unnecessary device metadata. |
| 7. Password-reset recovery | **OPEN — failure recovery must be approved before implementation.** | The adopted order is to revoke BroilerOS sessions only after confirmed successful password reset; definitive update failure preserves sessions. Pre-update revocation remains **unapproved** and must not be implemented without explicit owner approval. Define fail-closed reconciliation if the remote update is ambiguous or succeeds but the local revocation transaction fails. | Do not enable password reset until ambiguous outcomes and local-revocation failure have a reviewed recovery path. Never silently revoke sessions before attempting the password update. |

## 11. References

Official references reviewed for this plan:

- [Supabase user sessions](https://supabase.com/docs/guides/auth/sessions)
- [Supabase server-side Auth advanced guide](https://supabase.com/docs/guides/auth/server-side/advanced-guide)
- [Supabase password-based Auth and PKCE flows](https://supabase.com/docs/guides/auth/passwords)
- [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Supabase passwordless email sign-in and OTP expiry](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Supabase local CLI configuration](https://supabase.com/docs/guides/local-development/cli/config)
- [Supabase JWT signing keys](https://supabase.com/docs/guides/auth/signing-keys)
- [Supabase JWT verification and JWKS](https://supabase.com/docs/guides/auth/jwts)
- [Supabase JavaScript client initialization and Auth options](https://supabase.com/docs/reference/javascript/initializing)
- [Supabase sign-out scopes](https://supabase.com/docs/guides/auth/signout)
- [Supabase TOTP MFA](https://supabase.com/docs/guides/auth/auth-mfa/totp)
- [Supabase `getUser`](https://supabase.com/docs/reference/javascript/auth-getuser),
  [`getClaims`](https://supabase.com/docs/reference/javascript/auth-getclaims),
  [`signInWithOtp`](https://supabase.com/docs/reference/javascript/auth-signinwithotp),
  [`verifyOtp`](https://supabase.com/docs/reference/javascript/auth-verifyotp),
  and [`refreshSession`](https://supabase.com/docs/reference/javascript/auth-refreshsession)
- Supabase [`auth.admin.getUserById(userId)`](https://supabase.com/docs/reference/javascript/auth-admin-getuserbyid)
- Supabase [`auth.admin.signOut(jwt, scope)`](https://supabase.com/docs/reference/javascript/auth-admin-signout)
- [Supabase Postgres roles](https://supabase.com/docs/guides/database/postgres/roles)
  and [Postgres connection methods](https://supabase.com/docs/guides/database/connecting-to-postgres)
- Fastify [plugin model](https://fastify.dev/docs/latest/Reference/Plugins/) and
  official [`@fastify/cookie`](https://github.com/fastify/fastify-cookie),
  [`@fastify/cors`](https://github.com/fastify/fastify-cors),
  [`@fastify/csrf-protection`](https://github.com/fastify/csrf-protection),
  and [`@fastify/rate-limit`](https://github.com/fastify/fastify-rate-limit)
  compatibility/readme documentation.

These references establish documented behavior and published compatibility
ranges, not a tested integration in this repository. Revalidate them against
the exact pinned package versions and selected hosted Supabase plan before
implementation or production release.
