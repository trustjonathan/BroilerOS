# BroilerOS Backend Folder Structure and Authentication-to-Database Request Flow

**Status:** Detailed implementation blueprint — approved architecture pattern, not implemented code  
**Repository:** `trustjonathan/BroilerOS`  
**Last reviewed:** 2026-12-08  
**Related documents:** [Backend Roadmap](./BACKEND_ROADMAP.md) · [Security Architecture](./SECURITY_ARCHITECTURE.md) · [Database Workflow](./DATABASE_WORKFLOW.md) · [Current Architecture](./ARCHITECTURE.md)

> This document describes the intended backend structure and request lifecycle. It does not claim that the backend, Supabase project, authentication routes, cookies, database tables, RLS policies or migrations already exist. The current repository remains a React/Vite frontend preview with in-memory data providers.

---

## 1. Purpose and architecture boundary

BroilerOS already has a completed React PWA screen set. The backend must replace the demo data sources without moving business rules into page components or redesigning screens.

The selected architecture is:

- **Frontend:** existing React 19 + TypeScript + Vite PWA.
- **Backend:** TypeScript + Node.js + Fastify, deployed to Render.
- **Authentication:** Supabase Auth email/password.
- **Session transport:** server-managed, secure, HttpOnly cookie. The browser does not receive Supabase access or refresh tokens.
- **Data access:** `@supabase/supabase-js` inside the Fastify backend. The backend creates a user-scoped Supabase client for each authenticated request.
- **Database:** Supabase managed PostgreSQL with grants, constraints and RLS.
- **Migrations:** Supabase CLI SQL migrations under the repository-root `supabase/migrations/`.
- **Admin authorization:** a trusted application database permission source and backend authorization checks. Never trust a role from the browser or editable Supabase `user_metadata`.
- **Hosting:** Render backend service, deployed from the GitHub repository.

The PWA calls the Fastify API only. It must not query farmer, farm, flock, finance, marketplace or admin tables directly through Supabase.

### 1.1 System boundary

```text
┌──────────────────────────────────────────────┐
│ Browser / installable React PWA               │
│ Existing screens + data-source adapters      │
│ No database queries; no Supabase secret keys  │
└──────────────────────┬───────────────────────┘
                       │ HTTPS
                       │ Cookie sent automatically
                       │ CSRF token/header on writes
                       ▼
┌──────────────────────────────────────────────┐
│ Fastify API on Render                         │
│                                              │
│ Request ID → CORS/CSRF → rate limit           │
│      → session/authentication hook             │
│      → route schema validation                 │
│      → service/business authorization          │
│      → domain repository                       │
│      → request-scoped Supabase client          │
└──────────────────────┬───────────────────────┘
                       │ Supabase Data API
                       │ User access token + publishable key
                       ▼
┌──────────────────────────────────────────────┐
│ Supabase                                       │
│ Auth → PostgreSQL grants → RLS → constraints   │
│      → reviewed SQL functions/RPC when atomic  │
└──────────────────────────────────────────────┘
```

**Important:** a successful login establishes identity, not unrestricted permission. Every request still needs resource-level authorization, and PostgreSQL RLS remains an independent enforcement boundary.

---

## 2. Proposed repository folder structure

Keep the existing frontend at the repository root for now. Add a separate `backend/` Node.js application rather than restructuring the completed frontend into a new monorepo. Keep Supabase configuration and migrations at the repository root so local database tooling and schema history have one predictable location.

The following is the intended target structure. Directories marked `(new)` do not currently exist.

```text
BroilerOS/
│
├── src/                              # EXISTING React/Vite PWA
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/
│   ├── data/
│   │   ├── workspace.ts              # Existing farmer data-source contract
│   │   ├── WorkspaceDataProvider.tsx
│   │   ├── admin.ts                  # Existing admin data-source contract
│   │   └── AdminDataProvider.tsx
│   ├── i18n/
│   ├── pages/
│   └── styles.css
│
├── backend/                          # NEW Fastify API application
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── README.md
│   │
│   ├── src/
│   │   ├── app.ts                    # Builds Fastify instance and registers plugins/routes
│   │   ├── server.ts                 # Process entry point; listen and graceful shutdown
│   │   │
│   │   ├── config/
│   │   │   ├── env.ts                # Parse/validate environment variables at startup
│   │   │   ├── constants.ts          # Non-secret application constants
│   │   │   └── origins.ts            # Explicit allowed frontend origins
│   │   │
│   │   ├── plugins/
│   │   │   ├── request-context.ts    # Request ID and safe request metadata
│   │   │   ├── cookies.ts            # Cookie parsing/serialization
│   │   │   ├── cors.ts               # Exact-origin credentialed CORS policy
│   │   │   ├── csrf.ts               # CSRF token and Origin checks
│   │   │   ├── rate-limit.ts         # Authentication and abuse-sensitive limits
│   │   │   ├── authentication.ts     # Session resolution and request identity
│   │   │   ├── authorization.ts      # Shared authorization helpers/decorators
│   │   │   ├── error-handler.ts      # Safe, consistent API errors
│   │   │   └── observability.ts      # Structured logs and request timings
│   │   │
│   │   ├── lib/
│   │   │   ├── supabase/
│   │   │   │   ├── auth-client.ts    # Supabase Auth client for sign-in/recovery
│   │   │   │   ├── user-client.ts    # Creates user-scoped client per request
│   │   │   │   ├── admin-client.ts   # Isolated privileged client; narrow use only
│   │   │   ├── auth/
│   │   │   │   ├── session-registry.ts # Private session lookup and persistence
│   │   │   │   └── refresh-coordinator.ts # Fenced provider-token refresh flow
│   │   │   ├── errors/
│   │   │   │   ├── app-error.ts
│   │   │   │   └── supabase-error.ts
│   │   │   └── security/
│   │   │       ├── csrf-token.ts
│   │   │       └── constant-time.ts  # Only if a reviewed use case requires it
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── auth.schemas.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.repository.ts
│   │   │   │   └── auth.types.ts
│   │   │   │
│   │   │   ├── profiles/
│   │   │   ├── farms/
│   │   │   ├── houses/
│   │   │   ├── batches/
│   │   │   ├── flock-records/
│   │   │   ├── finance/
│   │   │   ├── reports/
│   │   │   ├── knowledge/
│   │   │   ├── marketplace/
│   │   │   ├── admin/
│   │   │   ├── audit/
│   │   │   └── privacy/
│   │   │
│   │   ├── shared/
│   │   │   ├── schemas/              # Reusable TypeBox primitives
│   │   │   ├── types/                # Shared server-only types
│   │   │   ├── utils/
│   │   │   └── http/
│   │   │       ├── response.ts       # Standard success/error response helpers
│   │   │       └── pagination.ts
│   │   │
│   │   └── types/
│   │       ├── fastify.d.ts          # Fastify request decorations
│   │       └── database.types.ts     # Generated Supabase database types
│   │
│   └── tests/
│       ├── unit/
│       ├── integration/
│       ├── security/
│       └── fixtures/
│
├── supabase/                         # NEW Supabase CLI project
│   ├── config.toml
│   ├── migrations/
│   │   ├── <timestamp>_initial_schema.sql
│   │   ├── <timestamp>_identity_and_roles.sql
│   │   ├── <timestamp>_farm_rls.sql
│   │   └── ...
│   ├── seed.sql                      # Local/test-only deterministic data
│   └── tests/
│       └── database/                 # pgTAP or equivalent RLS/function tests
│
├── docs/
│   ├── BACKEND_ROADMAP.md
│   ├── BACKEND_STRUCTURE_AND_AUTH_FLOW.md
│   ├── DATABASE_WORKFLOW.md
│   └── SECURITY_ARCHITECTURE.md
│
├── .github/
│   └── workflows/                    # Later: CI checks and protected migration job
│
├── package.json                      # Existing frontend package
├── package-lock.json
├── vite.config.ts
└── ...
```

### 2.1 Why separate `backend/` from `src/`

The root `src/` directory is the browser application. The backend has different runtime assumptions, secrets, dependencies, tests and deployment commands.

Separating them prevents:

- Node-only modules and secrets from entering the Vite browser bundle.
- Backend route code from being imported by React components.
- Frontend and backend dependencies from becoming one confusing package.
- Render from accidentally starting the Vite development server instead of the API.

The existing root `package.json` remains the frontend package. The backend gets its own `package.json` and lockfile. The current root package pins Node.js `22.23.5` through Volta; initially pin the backend to the same tested runtime to avoid local/deployment drift, and change it only through a deliberate compatibility review. Render's service root directory will be `backend`; the Supabase CLI project remains at repository root. The exact Render build/start commands and CI path filters will be recorded when deployment configuration is implemented.

### 2.2 Responsibilities of important files

| File / folder | Responsibility | Must not do |
|---|---|---|
| `app.ts` | Create Fastify instance, register plugins in safe order, register route modules | Listen on a network port |
| `server.ts` | Load validated config, call app builder, listen, handle shutdown | Contain business logic |
| `config/env.ts` | Validate required environment variables and fail startup if missing | Provide production secret defaults |
| `plugins/authentication.ts` | Resolve and verify session; attach trusted actor context to request | Decide every module's business permission |
| `plugins/authorization.ts` | Shared role/permission guard utilities | Trust request body roles |
| `lib/supabase/auth-client.ts` | Perform Supabase Auth operations with publishable key | Use service-role key for sign-in |
| `lib/supabase/user-client.ts` | Create a request-scoped client carrying one user's verified JWT | Share mutable user auth state across requests |
| `lib/supabase/admin-client.ts` | Expose narrowly defined privileged operations | Become the default repository client |
| `lib/auth/session-registry.ts` | Resolve opaque cookie hashes and coordinate encrypted server-side provider credentials and BroilerOS session state | Store provider tokens in browser cookies or refresh outside the fenced coordinator |
| `modules/*/*.routes.ts` | Define HTTP paths, schemas, status codes and call services | Contain SQL or complex business rules |
| `modules/*/*.schemas.ts` | TypeBox request/response validation schemas | Accept arbitrary SQL, raw filters or client-selected permissions |
| `modules/*/*.service.ts` | Business rules, authorization decisions, transaction orchestration | Trust client-supplied ownership |
| `modules/*/*.repository.ts` | Typed Supabase queries and persistence mapping | Make user-facing policy decisions alone |
| `types/database.types.ts` | Generated database type definitions | Be hand-edited as the source of truth |
| `tests/security/` | IDOR, role escalation, CSRF, RLS and session tests | Use only the database owner role for RLS tests |

### 2.3 Standard module structure

A typical domain module should use the same separation:

```text
modules/farms/
├── farms.routes.ts       # HTTP endpoints
├── farms.schemas.ts      # TypeBox input/output schemas
├── farms.service.ts      # Farm rules and authorization
├── farms.repository.ts   # Supabase reads/writes
└── farms.types.ts        # Module-specific types
```

Example responsibility split for creating a farm:

1. Route validates the request body and authenticated request context.
2. Service derives the acting user from the trusted request context.
3. Service applies approved farm-creation rules and limits.
4. Repository inserts the farm using the request-scoped Supabase client.
5. PostgreSQL constraints and RLS enforce database-level invariants.
6. Service maps the database result to a safe response DTO.
7. Route returns the response without exposing internal columns.

A route must never accept `owner_id` from the browser as the farm owner. The service/repository derives ownership from the authenticated identity.

### 2.4 Module dependency direction

Allowed dependency direction:

```text
HTTP route
   ↓
Domain service
   ↓
Domain repository
   ↓
Request-scoped Supabase client
   ↓
Supabase PostgreSQL / RLS
```

Shared infrastructure (schemas, errors, logging, auth context) may be imported by modules. A repository must not import a route. A service must not import a React file. A domain module must not reach into another module's repository to bypass its service rules; expose an explicit service operation instead.

### 2.5 Admin modules are not a separate security system

Admin screens use the same Fastify API and authentication foundation as farmer screens. Admin routes add permission checks before the service executes.

- `owner`, `moderator` and `content_reviewer` are the existing frontend role labels, not yet a complete production permission matrix.
- Production permissions must be defined in trusted database records and enforced server-side.
- A role in a browser request, React state, local storage or Supabase `user_metadata` is never proof of authority.
- Support access to a farmer's private data must be a separate, reason-bound, time-limited, auditable grant. A general moderator role must not imply unrestricted farm access.
- Admin route visibility in React is only a user-interface convenience; API authorization is mandatory.

---

## 3. Authentication and session design

### 3.1 Selected pattern: Fastify as a Backend-for-Frontend (BFF)

The PWA communicates with Fastify, and Fastify communicates with Supabase. Supabase Auth is used for identity, but the browser does not directly manage Supabase access or refresh tokens.

The browser receives only a random opaque identifier in the secure session
cookie and a separate CSRF token. The cookie is:

- `HttpOnly`: JavaScript cannot read the authentication session.
- `Secure`: sent only over HTTPS in deployed environments.
- `SameSite=Lax` where frontend and API are deployed on the same site.
- `Path=/`.
- Host-only; do not set a broad parent-domain cookie unless a reviewed deployment requirement proves it necessary.
- Given an expiry consistent with the approved Supabase session policy.

Store only the cookie identifier's SHA-256 hash in the private BroilerOS
session registry; keep Supabase provider tokens encrypted server-side. Do not
use a token-bearing Supabase SSR cookie adapter or expose provider tokens to
browser JavaScript. The refresh coordinator and durable session registry
described in the [Phase 4 authentication plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md)
own refresh, rotation and revocation. If the frontend and API are not
same-site, reassess cookie SameSite/CORS behavior before deployment; do not
casually switch to permissive cross-site cookies.

**Why HttpOnly is appropriate here:** the PWA is not a Supabase client and does not need to read access or refresh tokens. It only calls the Fastify API. Therefore the server can own session refresh and forward the user's access token to Supabase without exposing tokens to browser JavaScript. This is a BFF design, not the usual browser-direct Supabase client pattern.

### 3.1.1 Adopted persistent farmer session lifetime policy

**Decision status:** Adopted product policy; implementation and verification are still pending.

BroilerOS is designed for farmers who may use the app intermittently and should not be forced to enter their password repeatedly. A farmer should normally authenticate once and remain signed in across browser closes, phone restarts and ordinary returns to the PWA. The session is persistent, but it is not permanent or exempt from security checks.

| Policy | Adopted requirement |
|---|---|
| Normal login experience | Sign in once; do not prompt for credentials on every visit or browser restart |
| Cookie type | Persistent, server-managed authentication cookie; not a browser-session-only cookie |
| Inactivity expiry | 90 days without qualifying authenticated activity |
| Absolute maximum age | 180 days from the original authentication, even if the session is continuously used |
| Renewal | Renew the inactivity window automatically during valid authenticated activity, subject to the absolute maximum age |
| Device handling | Each browser/device has its own revocable session |
| Manual logout | Revoke the current session and clear its cookie |
| Password/security event | Revoke affected sessions after password reset/change, account disable or other approved security event |
| Sensitive actions | Require fresh authentication where the risk justifies it; ordinary farm record work should not trigger repeated login prompts |

**How the lifetime limits work**

- The 90-day inactivity window is a rolling limit. Valid authenticated activity can refresh that inactivity deadline.
- The 180-day absolute limit is measured from the original sign-in and is not extended by routine activity. When it is reached, the farmer must authenticate again.
- Cookie expiry and the authoritative server-side session expiry must agree. A browser cookie must never keep an expired or revoked server session alive.
- The backend must validate the session on protected requests. Possession of a cookie alone is not sufficient authorization; resource ownership and permissions are checked separately.
- Session renewal and Supabase refresh-token rotation must use the durable server-side session registry and the single fenced refresh coordinator. Concurrent requests must not cause refresh-token rotation races that unexpectedly log the farmer out.
- Expired, revoked, malformed or unverifiable sessions are rejected. The API returns an unauthenticated response and the PWA asks the farmer to sign in again.

**Security boundaries**

- Use `HttpOnly`, `Secure` in production, an appropriately restrictive `SameSite` setting, host-only scope by default, and CSRF protection for state-changing requests.
- Do not store Supabase access or refresh tokens in browser local storage, session storage, or JavaScript-readable cookies.
- Do not log cookies, session identifiers, access tokens or refresh tokens.
- Provide a way to revoke an individual device session and, where appropriate, all sessions for an account.
- On shared or public devices, users should sign out when finished. Persistent login is intended for a farmer's own device, not unattended shared devices.
- Reauthentication for high-risk actions is an additional security check; it does not shorten the ordinary session lifetime for routine farm work.

These durations are the adopted initial product policy. They are not claimed to be Supabase defaults. Before production, verify that the chosen Supabase Auth configuration and server-side session registry can enforce both limits reliably. If the underlying provider imposes a shorter limit, document and resolve that mismatch rather than silently promising a longer session.

### 3.2 Sign-in sequence

```text
User enters email + password
          |
          v
PWA POST /api/v1/auth/login
          |
          v
Fastify validates body + rate limit
          |
          v
Auth service calls Supabase Auth
signInWithPassword(email, password)
          |
          v
Supabase Auth validates credentials
          |
          v
Session returned to Fastify
          |
          v
Server persists provider tokens encrypted in the session registry
and issues only an opaque HttpOnly + Secure + SameSite cookie
          |
          v
PWA receives success + safe profile DTO
(no access token, no refresh token)
          |
          v
Subsequent API requests automatically
include the session cookie
```

Detailed requirements:

1. Login is sent only over HTTPS.
2. Validate email format and password presence/length at the API boundary. Do not log either value.
3. Apply rate limiting before calling Supabase Auth.
4. Call Supabase Auth using the project URL and publishable key; never use a secret/service-role key to authenticate ordinary users.
5. If credentials are invalid, return a generic authentication error. Do not reveal whether an email address exists.
6. If email verification is configured as mandatory, an unverified account must not receive an application session with private-data access.
7. Persist the provider credentials encrypted in the server-side session registry and issue only the opaque BroilerOS cookie. Do not return access/refresh tokens in JSON.
8. Return only a safe response such as account ID, display name, and the minimum profile fields needed by the UI. Never return internal admin grants as editable client state.
9. Set `Cache-Control: no-store` on authentication/session responses.
10. Record security-relevant login metadata without recording passwords, tokens or unnecessary personal data.

Registration, verification and recovery follow the adopted account lifecycle: farmers self-register with email/password; verified email is required before private farm APIs; recovery is email-only and returns generic responses; and successful password reset revokes existing BroilerOS sessions. The adopted verification-link target is 24 hours, but the effective local and hosted Supabase expiry is unknown until inspected and tested. Do not claim provider behavior is verified or implement the unapproved pre-update revocation proposal. SMS is excluded.

### 3.3 Authenticated API request sequence

This is the central request path for farmer and admin data:

```text
1. PWA sends request + session cookie + CSRF header (for writes)
                         |
                         v
2. Fastify request ID, CORS, CSRF and rate-limit checks
                         |
                         v
3. Authentication hook reads session cookie
                         |
                         v
4. Restricted session-registry lookup validates the BroilerOS session
                         |
                         v
5. Verify the provider JWT and match subject/session ID to the registry;
   refresh only through the fenced refresh coordinator when required
                         |
                         v
6. Attach trusted request context:
   userId, auth state, request-scoped Supabase client
                         |
                         v
7. Route validates path/query/body with TypeBox
                         |
                         v
8. Service checks operation + farm/resource permission
                         |
                         v
9. Repository queries with request-scoped user client
                         |
                         v
10. Supabase Data API passes user JWT to PostgreSQL
                         |
                         v
11. PostgreSQL grants + RLS + constraints evaluate access
                         |
                         v
12. Service maps result to safe DTO; Fastify responds
```

**Identity verification:** the backend must not trust a user object obtained only from an unverified session object. Use the Supabase Auth verification method supported by the selected client version (for example, `getClaims()` for verified JWT claims or `getUser()` when a fresh Auth-server user record is required). Use `getSession()` only to retrieve the raw session/token after verification, not as proof that a cookie-supplied identity is valid. Test expired, malformed, tampered and revoked sessions.

**Session refresh:** only the fenced coordinator may refresh provider tokens. It must persist encrypted rotated credentials to the active registry row before using them; the opaque cookie does not carry provider tokens and is not rewritten to store rotated credentials. Supabase refresh tokens rotate, so per-session concurrency, ambiguous outcomes and restart recovery must follow the [Phase 4 refresh protocol](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md). Apply `Cache-Control: private, no-store` to authentication/session responses. Never cache an authenticated response in a shared CDN or service-worker cache.

### 3.4 Trusted request context

After authentication, the request may carry a server-created context similar to:

```ts
type AuthenticatedRequestContext = {
  userId: string;
  email: string | null;
  supabase: SupabaseClient<Database>;
  authMethod: "broileros-opaque-session";
};
```

This is a conceptual type, not implemented code. It must be created by the authentication plugin after successful session verification. Route handlers and services must not construct it from request body values.

Do not put an admin role or farm ownership claim in this context unless it has been resolved from a trusted source with an explicit freshness/revocation policy. A user's identity is stable for the request; their current application permissions must still be checked.

### 3.5 Authorization sequence

Authentication answers: **Who is making the request?**

Authorization answers: **May this user perform this action on this exact resource now?**

For every protected operation:

1. Identify the actor from the verified request context.
2. Identify the target resource from the route and trusted database relationships.
3. Determine the required permission for the action.
4. Check farm membership/ownership or the applicable admin permission.
5. Check resource state and business rules.
6. Execute through the user-scoped repository so RLS applies.
7. Record an audit event for sensitive/admin actions.
8. Return only fields the actor may see.

Example: `GET /api/v1/farms/:farmId/batches` must not return batches merely because the user is logged in. The service checks that the authenticated user has access to that farm; RLS independently enforces the permitted rows. Guessing another farm's UUID must not reveal its data.

For admin operations, the service checks the specific permission (for example, guide review versus role management). Do not implement a single broad `isAdmin` boolean as the permission model.

### 3.6 Sign-out

1. PWA sends `POST /api/v1/auth/logout` with the session cookie and CSRF header.
2. Fastify resolves the current session.
3. Commit immediate revocation of the current BroilerOS registry row and preserve any encrypted provider-revocation job.
4. Attempt Supabase provider-session revocation with explicit local scope; report failure separately and never claim provider revocation until confirmed.
5. Clear the single opaque cookie using matching path/security attributes.
6. Response is `204 No Content` or a documented result, with `Cache-Control: no-store`.
7. PWA clears in-memory user/profile data and returns to the sign-in screen.

A local-device sign-out must not unintentionally sign the user out of every device unless global sign-out is an explicit product action.

### 3.7 Password recovery and email verification

The adopted account lifecycle is email/password self-registration for farmers,
mandatory email verification before private farm APIs, email-only recovery
with generic responses, and revocation of BroilerOS sessions after a
successful password reset. The adopted verification-link target is 24 hours,
but the effective local and hosted Supabase expiry is unknown until inspected
and tested. The scanner-safe callback, reset sequence, and remaining approval
gates are specified in the [Phase 4 plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md).
Do not treat planned behavior as configured or implemented. SMS OTP, SMS
recovery and phone login are out of scope.

---

## 4. Exact data-access flow and RLS behavior

### 4.1 User-scoped Supabase client

For every authenticated request, create a Supabase client configured with:

- Project URL.
- Supabase publishable key.
- The access token from the verified session in the Authorization header.
- Server-safe auth options (no browser local-storage persistence and no shared mutable session state between requests).

The request-scoped client is the only client ordinary farmer repositories may use. Never place a user's token in a global singleton client. A shared client with a mutable Authorization header can leak one user's identity into another concurrent request.

### 4.2 What PostgreSQL sees

For a normal farmer request, Supabase receives the user's signed JWT. The Data API executes with the authenticated database role and makes the signed identity available to RLS, including through `auth.uid()`.

The database then evaluates:

1. PostgreSQL grants: is this role allowed to access this table/function at all?
2. RLS `USING`: may this actor see or target this row?
3. RLS `WITH CHECK`: may this actor insert/update a row with these values?
4. Constraints and foreign keys: are relationships and values structurally valid?
5. Function privileges: may this role execute the requested database function?

RLS does not replace service-layer business rules. Service checks do not replace RLS.

### 4.3 Example: farmer creates a daily flock record

```text
POST /api/v1/batches/{batchId}/records
  |
  +-- Authentication: establish userId from verified session
  |
  +-- Validation: validate record type, date, quantity and units
  |
  +-- Service:
  |     verify user can access batch's farm
  |     verify batch is in a state that accepts this record
  |     enforce approved flock/business rules
  |
  +-- Repository:
  |     insert using request-scoped Supabase client
  |
  +-- PostgreSQL:
  |     grants permit intended operation
  |     RLS verifies permitted farm/batch scope
  |     foreign keys/constraints validate relationships
  |
  +-- Response:
        return safe record DTO and updated summary if applicable
```

The repository must not insert a caller-provided `user_id` as the authority. The actor identity comes from the authenticated request. The database policy should independently verify the ownership/membership relationship.

### 4.4 Atomic multi-row operations

The Supabase JS client does not make several independent HTTP requests one transaction. If a workflow requires all related changes to commit or fail together, implement a reviewed PostgreSQL function/RPC or another explicitly approved transactional database path.

Examples:

- Flock mortality event plus batch bird-count update.
- Flock correction/reversal plus recalculated balance.
- Financial transaction plus its audit record.
- Admin role change plus audit event.

Prefer `SECURITY INVOKER`. A `SECURITY DEFINER` function is an exception and must have a fixed safe `search_path`, minimum EXECUTE grants, internal actor/permission checks, carefully reviewed SQL and dedicated negative security tests. Never assume that calling an RPC makes it safe automatically.

### 4.5 Privileged server operations

A separate server-only admin client may be necessary for a small number of trusted maintenance or platform operations. It must:

- Use the Supabase secret/service-role key only from Render's protected environment.
- Live in `lib/supabase/admin-client.ts` behind narrow, named operations.
- Never be imported by ordinary farmer repositories.
- Never be used as the default client for all API requests.
- Perform explicit actor, permission and resource checks before elevated access.
- Write audit events for sensitive operations.
- Be tested separately because service-role access bypasses RLS.

Do not give a normal farmer operation elevated access merely to make a failing RLS policy disappear.

---

## 5. API route organization

Use a versioned API prefix: `/api/v1`.

### 5.1 Route groups

| Route group | Example paths | Authentication |
|---|---|---|
| Health | `GET /health/live`, `GET /health/ready` | Public, no sensitive diagnostics |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Login public; others session-protected as appropriate |
| Profiles | `GET /profile`, `PATCH /profile` | Signed-in user |
| Farms | `GET /farms`, `POST /farms`, `GET /farms/:farmId` | Signed-in + farm authorization |
| Houses | `GET /farms/:farmId/houses`, `POST /farms/:farmId/houses` | Signed-in + farm authorization |
| Batches | `GET /farms/:farmId/batches`, `POST /farms/:farmId/batches` | Signed-in + farm authorization |
| Flock records | `GET /batches/:batchId/records`, `POST /batches/:batchId/records` | Signed-in + batch/farm authorization |
| Finance | `GET /farms/:farmId/expenses`, `POST /farms/:farmId/expenses`, sales equivalents | Signed-in + farm authorization |
| Knowledge | `GET /guides`, `GET /guides/:guideId` | Published public content may be public; saved guides require session |
| Marketplace | `GET /listings`, `POST /listings`, `POST /enquiries` | Public browse only if approved; writes require session and policy checks |
| Admin | `GET /admin/overview`, moderation/review/role routes | Signed-in + specific permission |
| Privacy | `POST /privacy/export`, `POST /privacy/deletion-request` | Signed-in + identity/ownership checks |

These paths are an organization proposal, not proof that every endpoint is approved for the first release. Keep the route list aligned with the existing screen actions and approved product scope. Do not expose unbuilt features simply because a folder exists.

### 5.2 Standard route implementation order

A protected route should follow this order:

1. Fastify global request protections run.
2. Authentication pre-handler establishes a trusted actor.
3. Route schema validates params, query and body.
4. Service checks action-specific authorization.
5. Repository reads/writes using the request-scoped client.
6. Service maps internal data to an output DTO.
7. Route returns the documented status code and response schema.

Validation should reject unknown or server-controlled fields such as `owner_id`, `created_by`, `role`, `is_admin`, internal balances and audit actor IDs when they are not legitimate user inputs.

---

## 6. Fastify plugin registration and request lifecycle

Register plugins in a deliberate order. Exact plugin APIs must be checked against the versions installed at implementation time.

Recommended high-level order:

1. Environment/config validation before listening.
2. Request ID and structured logger.
3. Cookie parser.
4. Exact-origin CORS configuration with credentials enabled only for approved origins.
5. Security headers and cache policy.
6. CSRF protection for cookie-authenticated state-changing routes.
7. Rate limiting.
8. Supabase auth/session utilities.
9. Authentication and authorization decorators/hooks.
10. Error handler and not-found handler.
11. Health routes.
12. Auth routes.
13. Farmer/domain routes.
14. Admin routes.

The app builder in `app.ts` registers the plugins and route modules. `server.ts` starts the listener only after configuration validation and closes the server cleanly on termination signals.

### 6.1 Cookie and CSRF controls

Because cookies are automatically attached by browsers, cookie authentication requires CSRF protection.

- Use exact allowed frontend origins; do not reflect arbitrary Origin headers.
- Credentialed CORS must list explicit origins, never wildcard `*`.
- Require a CSRF token/header for state-changing cookie-authenticated operations.
- Validate the request Origin/Referer against the approved origin list as an additional check.
- Use a CSRF design appropriate to the cookie/session mechanism (for example, a synchronizer token or a correctly implemented double-submit token).
- `SameSite=Lax` is defense in depth, not the only CSRF control.
- CORS is not a substitute for CSRF protection.
- Do not exempt a write endpoint merely because it is called by the PWA.

### 6.2 Deployment and same-site requirement

Prefer a production arrangement where the PWA and API are on the same site, for example an application host and an API subdomain under the same controlled domain. Keep the authentication cookie host-only to the API host and send it with credentialed API requests. Configure CORS for the exact PWA origin.

If the frontend and API are deployed on unrelated sites, cookie behavior and browser third-party-cookie restrictions can break authentication. Do not work around this by broadly enabling cross-site cookies without reviewing the deployment and threat model.

---

## 7. Frontend integration with the existing data providers

The current frontend already separates screen components from data-source contracts:

- `src/data/workspace.ts` defines the farmer workspace contract.
- `src/data/WorkspaceDataProvider.tsx` provides the farmer data source to pages.
- `src/data/admin.ts` defines the admin contract.
- `src/data/AdminDataProvider.tsx` provides the admin data source.

Keep these boundaries.

### 7.1 Add an API adapter, not network calls in screens

Proposed future frontend additions:

```text
src/
├── lib/
│   └── api/
│       ├── http.ts              # fetch wrapper, credentials, CSRF and error mapping
│       ├── auth-api.ts          # login/logout/current-user calls
│       └── api-error.ts         # typed API error representation
└── data/
    ├── apiWorkspaceDataSource.ts
    └── apiAdminDataSource.ts
```

- `http.ts` calls the Fastify API with `credentials: "include"`.
- It adds the CSRF header for state-changing requests using the approved CSRF token mechanism.
- It parses the standard API error envelope.
- It does not attach a Supabase access token; the browser never receives one.
- `apiWorkspaceDataSource.ts` implements the existing farmer data-source contract.
- `apiAdminDataSource.ts` implements the existing admin contract and handles authorization errors explicitly.
- Providers continue to expose loading, action error and refresh error states.
- Screen components continue to call provider methods rather than issuing HTTP requests themselves.

### 7.2 Session startup

On PWA startup:

1. Call `GET /api/v1/auth/me` with credentials included.
2. Fastify hashes the opaque cookie identifier and validates the matching active BroilerOS registry row, expiry, account state and provider JWT.
3. If valid, return the safe current-user/profile DTO and any non-sensitive UI capability hints.
4. If absent/expired/revoked, return `401`; the PWA shows the signed-out state.
5. The API remains the authority for every operation even if the frontend has cached a profile or capability hint.

A frontend capability hint may hide buttons for a better experience, but it is never authorization.

### 7.3 PWA and offline cache

- Do not cache authenticated API responses in the service worker's public/static cache.
- Do not cache `/api/v1/auth/*` responses.
- Use `Cache-Control: private, no-store` for authenticated responses unless a specific safe cache policy is separately approved.
- Clear in-memory user-specific state on sign-out and account switch.
- Do not put access tokens or refresh tokens in localStorage, IndexedDB or URLs.
- Offline data entry/synchronization remains a separate design decision. Do not treat the current PWA installability as proof that private offline sync is secure.

---

## 8. Environment variables and secrets

The backend should validate its environment at startup. Exact names can be finalized during implementation, but the intended categories are:

| Variable | Used by | Secret? | Notes |
|---|---|---:|---|
| `NODE_ENV` | Backend | No | `development`, `test`, `production` |
| `PORT` | Backend | No | Render-provided port |
| `APP_ORIGIN` / allowed-origin list | Backend | No | Exact approved PWA origins |
| `SUPABASE_URL` | Backend | No | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Backend | No | Publishable project key; not a secret, but keep config server-side for this BFF |
| `SUPABASE_SECRET_KEY` | Privileged server module only | **Yes** | Only if privileged operations are approved; never frontend |
| `SESSION_COOKIE_NAME` | Backend | No | Stable cookie name |
| `CSRF_SECRET` or equivalent | Backend | **Yes** | Only if the selected CSRF design requires a signing secret |
| `LOG_LEVEL` | Backend | No | Avoid verbose sensitive production logging |

Do not put any backend secret in root Vite variables or any variable prefixed with `VITE_`. Do not commit real values in `.env.example`. Render holds production secrets. Local secrets remain in ignored environment files.

---

## 9. Error handling and response contract

Use a consistent API error shape. Example only:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to perform this action.",
    "requestId": "request-correlation-id"
  }
}
```

Expected status behavior:

| Status | Meaning | Example |
|---|---|---|
| `200` | Successful read/update | Farm details |
| `201` | Resource created | New flock record |
| `204` | Successful no-content action | Logout |
| `400` | Invalid request shape/value | Malformed quantity |
| `401` | Missing, invalid, expired or revoked session | No valid session |
| `403` | Authenticated but not permitted | User lacks farm/admin permission |
| `404` | Resource absent or intentionally concealed | Unknown/inaccessible resource according to disclosure policy |
| `409` | Conflict with current resource state | Duplicate or invalid transition |
| `422` | Well-formed input fails a domain rule | Invalid business state |
| `429` | Rate limit exceeded | Repeated login attempts |
| `500` | Unexpected server error | Unhandled internal failure |
| `503` | Required dependency temporarily unavailable | Database/Auth outage |

Do not expose raw Supabase errors, SQL text, table names, stack traces, secret values or internal permission rules to the browser. Log sanitized error metadata with request ID and module context.

---

## 10. Security and integration test matrix

These tests are release gates, not optional later improvements.

### 10.1 Authentication and session tests

- Valid email/password login establishes a session cookie.
- Invalid credentials return a generic error and do not reveal account existence.
- Session cookie is HttpOnly, Secure in production, host-only, correctly scoped and SameSite-configured.
- Browser JavaScript cannot read the session cookie.
- Access/refresh tokens never appear in JSON responses, URLs, localStorage, logs or analytics.
- Missing, malformed, tampered, expired and revoked sessions are rejected.
- Near-expiry/expired provider tokens refresh only through the fenced
  coordinator; rotated credentials are durably persisted before use, while the
  browser receives no provider tokens.
- Refresh-token rotation is tested under simultaneous requests and multiple backend instances.
- Logout immediately denies the current BroilerOS session and clears its
  opaque cookie; provider revocation is tracked and reported separately.
- Password reset and account suspension behavior are tested after those policies are approved.

### 10.2 Authorization and RLS tests

Use at least two unrelated farmer accounts and separate farms.

- Farmer A cannot read Farmer B's farm, houses, batches, flock records, expenses or sales.
- Changing a resource UUID in the URL does not bypass service authorization or RLS.
- Farmer A cannot write a record referencing Farmer B's batch.
- A user cannot assign themselves another owner ID or admin role.
- A moderator cannot perform owner-only role-management operations.
- A content reviewer cannot inspect unrelated private financial data.
- A support-access grant is limited by its approved scope and expiry.
- Direct database/API attempts under `anon` and `authenticated` roles obey grants and RLS.
- A user-scoped query remains scoped even if the service accidentally omits a farm filter.

### 10.3 CSRF, CORS and abuse tests

- State-changing cookie-authenticated requests without a valid CSRF token fail.
- Requests from unapproved origins fail.
- Credentialed CORS never returns wildcard origin.
- Authentication and recovery endpoints enforce rate limits.
- Cross-site form submissions cannot create/update/delete records.
- Auth responses and refreshed-session responses are not cached by service workers/CDNs.
- No session cookie is sent over plain HTTP in production.

### 10.4 Data and transaction tests

- Foreign keys reject cross-farm references.
- Constraints reject invalid quantities and invalid state transitions.
- Multi-row flock/financial operations either commit fully or roll back fully.
- Audit events are created for the defined sensitive operations.
- Repeated/retried write requests do not duplicate records where idempotency is required.
- Migration tests run on a clean database and on an upgrade path.
- RLS tests run using non-owner roles, not only the migration/database owner.

---

## 11. Implementation order and exit criteria

Implement the foundation in this order. Do not begin with all farmer modules at once.

| Step | Work | Exit criteria |
|---|---|---|
| 1 | Create `backend/` package, TypeScript config, Fastify app/server and validated environment | API starts locally; health endpoint works; no secrets in source |
| 2 | Add request ID, logger, cookie, CORS, CSRF, rate-limit and error plugins | Security middleware tests pass |
| 3 | Implement Supabase Auth client, opaque-cookie issuance and private session registry | Login/logout/session lookup tests pass; browser receives no provider tokens |
| 4 | Implement authentication hook and trusted request context | Invalid sessions rejected; concurrent users remain isolated |
| 5 | Implement user-scoped Supabase client and generated database types | Every normal request uses caller identity; no global mutable auth client |
| 6 | Create initial schema, grants and RLS migrations | Clean reset and RLS test suite pass |
| 7 | Implement profile and farm vertical slice | Existing screens can load/save real data through providers |
| 8 | Implement houses, batches and flock ledger operations | Atomicity, ownership and audit tests pass |
| 9 | Implement finance, knowledge and marketplace modules according to approved scope | Each module has service, repository and security tests |
| 10 | Implement admin permission matrix and protected admin routes | Role escalation and support-access tests pass |
| 11 | Connect existing frontend API adapters | Screens use API providers; no demo fallback hides API failures |
| 12 | Deploy staging, run integration/security checks, then controlled production rollout | Rollback, backup and monitoring procedures tested |

### Foundation is not complete until

- The API has a documented local start/test workflow.
- All required environment variables are validated at startup.
- Login, logout, session refresh and current-user flows are tested.
- Cookie and CSRF controls work in the actual PWA/API origin arrangement.
- A request-scoped user client is used for normal queries.
- The privileged client is isolated and not used by ordinary farmer operations.
- RLS policies are tested with real non-owner roles.
- The first end-to-end farmer vertical slice uses the existing data-provider contract.
- The PWA service worker does not cache private authenticated responses.

---

## 12. Decisions still requiring explicit approval

The adopted account lifecycle and opaque-cookie BFF architecture are recorded
in this document and the [Phase 4 plan](./PHASE_4_AUTHENTICATION_AND_SESSIONS.md).
They remain unimplemented; do not reopen or silently alter the adopted
registration, verification, recovery, password-reset, or session-lifetime
requirements.

Phase 4 approval gates remain open for the final email expiry after runtime
verification; PostgreSQL session-role/connection and retention choices;
production JWT signing and hosting; administrator permissions/MFA recovery;
device-management scope; and password-reset failure recovery. The Phase 4 plan
is authoritative for gate status and implementation consequences.

Other backend decisions remain open and must not be silently invented:

1. Final same-site production domains for the PWA and API.
2. Final CSRF token implementation and compatible package.
3. Farm ownership versus shared-farm membership rules.
4. Whether buyers may browse marketplace listings without signing in.
5. Which modules and API endpoints belong in the first production release.
6. Whether any privileged service-role operation is actually needed after RLS and user-scoped operations are implemented.

Until a decision is approved, use restrictive defaults: deny access, keep the route disabled, or leave the capability out of the live release.

---

## 13. Official technical references

- [Supabase Auth server-side guidance](https://supabase.com/docs/guides/auth/server-side)
- [Supabase SSR advanced guide: sessions, refresh-token rotation and cookies](https://supabase.com/docs/guides/auth/server-side/advanced-guide)
- [Supabase: choosing a server package](https://supabase.com/docs/guides/auth/choosing-a-server-package)
- [Supabase: creating a server-side client](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Fastify TypeScript](https://fastify.dev/docs/latest/Reference/TypeScript/)
- [Fastify plugins](https://fastify.dev/docs/latest/Reference/Plugins/)
- [Fastify validation and serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/)

## Adopted account registration and email verification policy

**Decision status:** Approved product and security policy — 2026-12-08.  
**Implementation status:** Not implemented. This section records requirements; it does not claim that Supabase Auth settings, email templates, API routes, cookies or database controls have been configured.

### Registration and account privileges

- Farmer accounts use open self-registration. A farmer does not need an invitation to create an account.
- Administrator accounts are invitation-only. Public registration must never allow a registrant to choose, submit or self-assign an administrator role.
- The invitation and role-granting workflow must be controlled by trusted server-side logic and an authorized administrator. The exact invitation mechanism and administrator permission matrix remain implementation decisions.
- Email verification confirms control of the email mailbox; it does not by itself prove a person's identity, farm ownership, or professional qualification.

### Email verification and access gates

- Email verification is mandatory before a user can access private farm functionality.
- Verification is completed through an email verification link.
- The adopted verification-link target is 24 hours. The effective local and hosted Supabase expiry remains unknown until inspected and tested; do not claim the provider currently enforces 24 hours or change the adopted target based on a documentation default alone.
- Successful verification should automatically establish the user's persistent authenticated session through the Fastify BFF, so the user is not required to complete a separate sign-in immediately after verifying.
- Until verification succeeds, the user may access public information, including public knowledge content and the public onboarding experience.
- Until verification succeeds, the user must not create farms or create, read, update, or otherwise access private farm records or other private farm functionality. Backend authorization must enforce this restriction; hiding buttons or routes in the PWA is not sufficient.
- Verification links must be handled safely: invalid, expired, already-used and already-verified cases must produce truthful, understandable outcomes. A verified account must not be forced through verification repeatedly.

### Password recovery

- Password recovery uses email only. SMS recovery and SMS authentication are out of scope.
- Password-reset flows must not disclose whether an email address belongs to an existing account.
- A successful password reset revokes existing authenticated sessions. The user must authenticate again after the reset.
- Supabase Auth remains responsible for password storage and password verification; BroilerOS must not store plaintext passwords or implement its own password-hashing/authentication system.

### Email address changes

- Changing an account's email address requires verification of the new email address.
- The existing verified address must not simply be treated as proof that the replacement address is controlled by the user. Private account state must follow the provider's verified-email state and the approved change flow.

### Implementation and acceptance requirements

Before this policy is considered implemented, verify all of the following:

1. Public farmer registration works without an invitation.
2. Public registration cannot create or assign an administrator account or role.
3. An unverified account can access public information but is denied private farm endpoints, including direct API requests.
4. Inspect and test the effective local and hosted expiry around the boundary for confirmation, recovery, email changes and invitations against the adopted 24-hour target.
5. A valid verification callback establishes the persistent server-managed BFF session without exposing access or refresh tokens to browser JavaScript.
6. Expired, invalid, replayed and already-consumed verification links are handled safely and clearly.
7. Password recovery is email-only, avoids account enumeration, and a successful reset revokes existing sessions.
8. An email change is not treated as complete until the new address is verified.
9. No SMS provider, SMS OTP, or SMS recovery path is introduced by this policy.

These requirements must be tested against actual local and hosted Supabase Auth configuration, the opaque-cookie session registry, refresh coordinator, and deployed callback origins. The adopted farmer session lifetime policy in section 3.1.1 remains applicable after verification: persistent session, 90-day rolling inactivity expiry and 180-day absolute maximum age.

