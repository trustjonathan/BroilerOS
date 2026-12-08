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
  `1fef810a49791039bfb77e3e4c18be183500a4d4`.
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
  [Documentation discrepancies](#7-documentation-discrepancies-to-resolve).

## 2. Product requirements to preserve

Treat these as adopted product requirements, not implemented behavior:

- Farmers may self-register using email and password. Email verification is
  mandatory before private farm APIs are available.
- The verification link expires after 24 hours. Successful verification should
  establish the persistent application session.
- Administrators are invitation-only. Public registration must never accept or
  grant a role, permission, or admin flag.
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
- The local CLI config documents `auth.email.otp_expiry`, defaulting to 3600
  seconds, and `auth.sessions.timebox` / `auth.sessions.inactivity_timeout`.
  The required 24-hour email-link lifetime and the 90/180-day values must be
  validated against the pinned CLI and the eventual hosted Auth settings; this
  repository has not configured or tested them.
- No hosted Supabase project or hosting plan is linked to this repository, so
  hosted-plan availability and settings cannot be confirmed in this task.
- `verifyOtp` accepts a token hash and is documented as logging in the user.
  This supports a server callback that can establish the BFF session, but the
  exact callback, session persistence, and email-client link-scanner behavior
  remain integration-test requirements.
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

Keep Supabase Auth for identity, email verification, password recovery, and
provider session issuance. Use a BroilerOS session layer only as the secure
server-side transport and revocation boundary; do not duplicate password
authentication.

The browser should receive one opaque, cryptographically random session
identifier in a host-only cookie. It must not contain a Supabase JWT, refresh
token, serialized Supabase session, or user role. Production cookie properties:

- `HttpOnly`, `Secure`, `Path=/`, no `Domain`, and a reviewed `SameSite` value.
- Prefer a `__Host-` cookie name in HTTPS production if its required attributes
  can be met. Development may need a separate cookie name/configuration.
- Cookie expiry is a user-experience limit only. The server-side record is the
  authority for revocation, inactivity, and absolute expiry.

The backend needs a durable, shared session store because the existing backend
may restart or run on more than one instance. An in-memory-only store or a
stateless encrypted cookie containing provider tokens does not meet the
approved per-device revocation and no-browser-token requirements. A candidate
is a restricted PostgreSQL session registry containing a hash of the opaque
cookie ID, the user/session identifiers, encrypted provider token material,
creation time, `last_seen_at`, absolute expiry, and revocation state. The
encryption key must be held only in the backend's protected runtime
configuration; tokens must be encrypted at rest and excluded from logs. This
storage choice and its transaction/concurrency design require approval before
the first migration.

For each authenticated request:

1. Resolve the opaque cookie to a non-revoked, non-expired server-side record.
2. Enforce the 90-day inactivity and 180-day absolute limits before updating
   activity timestamps.
3. Refresh the provider session only when needed, atomically persist the
   rotated tokens, and prevent parallel refreshes for one session.
4. Verify the Supabase identity using the selected Auth method and attach a
   trusted actor to the Fastify request. Use a request-scoped Supabase client
   with that user's verified access token for normal database operations so
   PostgreSQL RLS receives the user identity.
5. Resolve account status and trusted admin permissions server-side. Never
   derive authority from request JSON, React state, or editable
   `user_metadata`.

The BFF session registry must be checked on every protected request so logout,
device revocation, account disable, password reset, and the exact application
timeouts take effect immediately at the API boundary. Supabase's own
`auth.sessions` record or a still-unexpired access JWT alone is not a
sufficient application-session check. Provider-side timeouts should also be
configured as a defense-in-depth backstop where the hosted plan supports them.

## 5. Proposed flow and API contract

Endpoint names below are proposed; align them with the existing API versioning
conventions before implementation. Auth responses must use `Cache-Control:
no-store`; never return provider tokens.

| Flow | Proposed behavior |
|---|---|
| `POST /api/v1/auth/register` | Validate email/password/profile input; call Supabase Auth sign-up; return a generic “check your email” response. Ignore/reject all client-supplied role or privilege fields. Do not issue private-data access before verified email and active app profile. |
| Email confirmation callback | Use a fixed, allowlisted callback URL and Supabase token-hash verification. On success, provision/resolve the farmer profile, create a server-side session, set the opaque cookie, and redirect only to a same-origin allowlisted path. Do not log token hashes or allow open redirects. Verify scanner/prefetch behavior before choosing whether the callback consumes a link on GET. |
| `POST /api/v1/auth/login` | Call Supabase email/password sign-in; require verified email and active account; create a new per-device server session and rotate the session identifier. Return only safe user/profile data. |
| `GET /api/v1/auth/session` | Return minimal authenticated state and safe identity/permission summaries. Return unauthenticated when the opaque session is absent, expired, revoked, or unverifiable. |
| `POST /api/v1/auth/logout` | Require CSRF protection; revoke only the current server session, call Supabase sign-out with explicit local scope, and clear the cookie. Treat provider revocation failure explicitly while ensuring the local BFF session is unusable. |
| `POST /api/v1/auth/password/recovery` | Use Supabase email recovery. Return the same generic response for existing and unknown accounts; rate-limit and do not reveal delivery errors that identify an account. |
| Recovery callback / password update | Verify the one-time token through the backend, update the password through Supabase Auth, revoke all affected BroilerOS sessions, and require a fresh sign-in unless a different post-reset policy is explicitly approved. |
| Session/device management | Maintain per-device metadata and revocation in the server-side session registry. Prove the provider-side revoke behavior for one selected session; do not use global sign-out for a single-device action. |
| Admin invitation | Use a trusted server-only invitation/grant workflow, bind it to a verified intended identity, and assign membership only in protected application storage. No registration request may create an admin. |

Use the Supabase Auth publishable key only in trusted backend calls as required;
never use a secret/service-role key for ordinary user sign-in or farmer data
queries. Any privileged admin client must be isolated to narrowly scoped server
operations. Do not add a `password_hash` column or duplicate Supabase Auth user
credentials. A profile row, if needed, should key to `auth.users.id`; roles and
permissions belong in trusted application state, not the profile's editable
metadata.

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

## 7. Documentation discrepancies to resolve

The policy values in `BACKEND_ROADMAP.md`, `IMPLEMENTATION_MAP.md`, and the
Phase 3/Phase 4 implementation log record farmer self-registration,
administrator invitations, mandatory email verification, 24-hour links,
email-only recovery, and the 90/180-day session policy. Some older passages
still call registration/verification/recovery policy undecided in
`BACKEND_STRUCTURE_AND_AUTH_FLOW.md`, `SECURITY_ARCHITECTURE.md`, and
`DATABASE_WORKFLOW.md`. Treat those passages as stale and reconcile them before
implementation; do not reopen already adopted product decisions by accident.

Additionally, `SECURITY_ARCHITECTURE.md` §5.2 and `DATABASE_WORKFLOW.md` §5.4
recommend application-side Argon2id hashing if password auth is used. That
does not match the selected Supabase Auth email/password provider: Supabase
Auth owns password hashing and verification. Correct these passages before
implementation so no parallel password system is created.

Finally, the existing backend flow describes a cookie-backed Supabase session
adapter without resolving where provider tokens live. The strict product rule
that the browser must not receive or store those tokens rules out the
token-bearing `@supabase/ssr` cookie design as-is. The intended architecture
must explicitly select and test an opaque cookie plus durable server-side
session storage, or obtain approval to relax that requirement. Do not implement
the currently ambiguous cookie wording as if a compatible adapter had already
been proven.

## 8. Implementation sequence and exit criteria

1. Resolve the approval gates below and align the conflicting documentation.
2. Pin `@supabase/supabase-js` and required Fastify plugins; extend backend
   environment validation without logging secret values.
3. Build a focused prototype that proves sign-up, token-hash confirmation,
   opaque cookie issuance, server-side token persistence, refresh rotation,
   CSRF, local logout, and one-device revocation across concurrent requests.
   Do not begin private farm modules until this gate passes.
4. Review the minimal Phase 4 migration(s): profile linkage to `auth.users`,
   protected session registry if selected, invitation/membership records if
   required. Define ownership, privileges, RLS/grants, retention, encryption,
   and failure handling. Do not add placeholder tables or seed identities.
5. Implement sign-up, verification callback, sign-in, session inspection,
   logout, recovery, and reset; then add frontend auth state and guards.
6. Configure provider email-confirmation and session timeout settings in local
   and hosted non-production environments. Verify callback allowlists, 24-hour
   token expiry, 90/180-day boundaries, email-change confirmation, and reset
   revocation using real Supabase Auth behavior.
7. Add admin invitation and MFA behavior only after the permission model and
   admin MFA policy are approved.

Phase 4 is complete only when tests demonstrate:

- Verified and unverified signup behavior; an unverified user is denied by
  direct API calls as well as by the UI.
- 24-hour verification expiry, callback safety, session establishment, and
  email-change verification.
- Correct sign-in, recovery, generic recovery response, reset, logout, and
  session revocation behavior.
- Browser cookies contain only an opaque identifier; response bodies, browser
  storage, logs, and URLs contain no Supabase access/refresh tokens.
- Cookie flags, explicit credentialed CORS, CSRF rejection, rate limiting, and
  no shared caching of auth responses.
- Correct 90-day rolling inactivity and 180-day absolute expiry boundaries,
  including parallel requests and token refresh/rotation.
- Separate-device sessions and revocation, disabled-account denial, and no
  privilege escalation through public registration or editable metadata.
- RLS integration tests using ordinary user-scoped JWTs; service-role code is
  limited to reviewed privileged operations.

## 9. Approval gates before implementation

1. **Session storage:** approve a durable shared server-side registry for
   provider tokens and an opaque browser cookie, including the encryption key
   management and operational cost. Alternatively, explicitly relax the strict
   no-browser-token requirement before choosing a token-bearing cookie design.
2. **Hosting:** confirm the frontend/API domain arrangement and exact origins.
   Confirm the Supabase plan supports the provider session-timeout controls, or
   accept that BroilerOS server-side enforcement is authoritative.
3. **Reset semantics:** confirm that password reset revokes every device and
   requires a new sign-in, or state the desired current-device behavior.
4. **Admin security:** approve the role/permission matrix and whether TOTP MFA
   is mandatory before initial admin access.
5. **Session device management:** approve which metadata is shown to users and
   whether users can revoke individual devices or only sign out the current
   device / all devices.

## 10. References

Official references reviewed for this plan:

- [Supabase user sessions](https://supabase.com/docs/guides/auth/sessions)
- [Supabase server-side Auth advanced guide](https://supabase.com/docs/guides/auth/server-side/advanced-guide)
- [Supabase password-based Auth and PKCE flows](https://supabase.com/docs/guides/auth/passwords)
- [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Supabase local CLI configuration](https://supabase.com/docs/guides/local-development/cli/config)
- [Supabase sign-out scopes](https://supabase.com/docs/guides/auth/signout)
- [Supabase `getUser`](https://supabase.com/docs/reference/javascript/auth-getuser),
  [`getClaims`](https://supabase.com/docs/reference/javascript/auth-getclaims),
  [`verifyOtp`](https://supabase.com/docs/reference/javascript/auth-verifyotp),
  and [`refreshSession`](https://supabase.com/docs/reference/javascript/auth-refreshsession)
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
