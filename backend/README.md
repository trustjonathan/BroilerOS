# BroilerOS backend

The backend is a separate TypeScript/Fastify application. The React/Vite PWA
remains in the repository root and will call this API when its live adapter is
implemented.

## Requirements

- Node.js 22.23.5 (matches the repository's current Volta pin).
- npm.

## Install and run

From the repository root:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

With the sample environment file, the development server listens at
`http://127.0.0.1:3001`. Node loads the optional `.env` file through its
built-in environment-file support. Render supplies its own environment
variables; do not commit real credentials.

## Commands

```powershell
npm run typecheck
npm test
npm run build
npm start
```

## Current endpoint

- `GET /health` — process-level health only. It does not claim that Supabase,
  authentication, email, storage or any other external dependency is ready.
- Every response includes a server-generated `x-request-id` for support and
  log correlation.

## Security controls

- `CORS_ALLOWED_ORIGINS` is a comma-separated list of canonical origins. Set it
  to the exact frontend origin, such as `http://localhost:5173` for local Vite
  development. An empty value disables browser cross-origin access outside
  production; production requires at least one HTTPS origin.
- CORS allows only configured origins, `GET`, and no custom request headers.
  Credentialed CORS is disabled. CORS is not authentication.
- Fastify Helmet sets API-appropriate headers, including `X-Content-Type-Options`
  and `X-Frame-Options: DENY`. HSTS and CSP are intentionally not set here.
- Request bodies are limited to 1 MiB. Oversized requests use the safe 413
  error envelope.
- Pino redacts request headers and common password, token, API-key,
  client-secret and session-token fields. Request bodies are not logged.
  Unexpected 5xx logs retain the safe error type and request ID, not arbitrary
  exception messages or stacks.

## Database access boundary

- Ordinary repository operations use a request-scoped Supabase client authorized
  by the server-verified provider access token. Missing or malformed tokens
  fail closed and do not construct a repository client.
- `createRequestScopedRepositoryFactory()` is the only normal repository-client
  factory. Repositories receive a typed Supabase client; routes and frontend
  components do not create database clients directly.
- Privileged Supabase clients remain server-only for approved session/provider
  operations. They are not accepted by the normal repository factory.
- Repository inputs must not contain browser-chosen account, owner, role,
  privilege, audit actor, or calculated server fields.
- Domain schema and RLS policies for farms, houses, batches, records, finance,
  and marketplace remain unimplemented and belong to later 6b/domain work.

## Current limitations

Feature 5a adds server-only Supabase configuration, a private session-registry
migration, opaque-session identifier and expiry utilities, cookie issuance and
clearing helpers, and protected-request resolution interfaces. Registration,
email verification, password recovery, email changes, sign-in/out routes,
cookie CSRF enforcement, auth-specific rate limiting, frontend session startup,
and live provider or database validation remain unimplemented.

Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in development/test when
Supabase-backed behavior is exercised. `SUPABASE_SECRET_KEY` is required for
production only. Production also requires `SESSION_CREDENTIAL_ENCRYPTION_KEY`,
a 32-byte hex key used to encrypt provider credentials before PostgreSQL storage.
Rotate it only with a reviewed credential-recovery process. These values must remain server-only; no provider tokens or
session identifiers are logged or returned to browser code.
