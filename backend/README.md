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

## Current limitations

This is only the HTTP foundation. It does not yet include authentication,
cookies/sessions, Supabase clients, database migrations, business routes,
authorization, CSRF, CORS, rate limiting or production readiness checks.
Those are separate phases and must be added with their own tests and reviews.
