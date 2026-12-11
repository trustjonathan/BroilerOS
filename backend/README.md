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

## Current limitations

This is still only the HTTP foundation. It does not include authentication,
cookies/sessions, Supabase clients, database migrations, business routes,
authorization, CSRF, auth-specific rate limiting or production readiness
checks. Production origins must be supplied by deployment configuration; no
production domain is selected in the repository. CSRF enforcement and
auth-specific abuse limits belong to Feature 5, after the session contract is
implemented and approved.
