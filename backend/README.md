# BroilerOS backend

The backend is a separate TypeScript/Fastify application. The React/Vite PWA
remains in the repository root and will call this API when its live adapter is
implemented.

## Requirements

- Node.js 22.x (the repository currently pins Node.js 22.23.5).
- npm.

## Install and run

From the repository root:

```powershell
cd backend
npm install
npm run dev
```

The development server listens on `http://127.0.0.1:3001` by default.
Override values with environment variables or copy `.env.example` to
`.env`. Do not commit real credentials.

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

## Current limitations

This is only the HTTP foundation. It does not yet include authentication,
cookies/sessions, Supabase clients, database migrations, business routes,
authorization, CSRF, CORS, rate limiting or production readiness checks.
Those are separate phases and must be added with their own tests and reviews.
