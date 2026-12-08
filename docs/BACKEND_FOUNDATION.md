# Backend foundation — first implementation slice

**Status:** Initial HTTP foundation implemented in source; dependency installation and executable verification remain pending in the current environment.

## Scope

This slice creates only the smallest testable Fastify process. It deliberately does not implement authentication, sessions, Supabase access, database schema, CORS, CSRF, rate limiting or business routes.

## Files

| File | Responsibility |
|---|---|
| `backend/package.json` | Isolated backend dependencies and scripts |
| `backend/tsconfig.json` | Strict Node.js ESM TypeScript compilation |
| `backend/.env.example` | Non-secret local runtime settings |
| `backend/src/config/env.ts` | Validates runtime environment and safe defaults |
| `backend/src/routes/health.ts` | TypeBox-validated process health endpoint |
| `backend/src/plugins/error-handler.ts` | Consistent, request-correlated and non-sensitive API errors |
| `backend/src/app.ts` | Builds the Fastify instance without listening |
| `backend/src/server.ts` | Starts the process and handles SIGINT/SIGTERM |
| `backend/tests/unit/env.test.ts` | Environment parser tests |
| `backend/tests/integration/health.test.ts` | In-process health and safe 404 tests |

## Design notes

- Backend dependencies are isolated from the frontend package.
- The backend targets Node.js 22.x, matching the repository's current runtime family.
- Environment parsing is explicit and rejects invalid values; no secret defaults are introduced.
- Fastify application construction is separate from the process entry point so tests can use `inject()` without opening a port.
- Fastify's generated request ID is accepted from the `x-request-id` header and included in safe error responses.
- Unexpected 5xx errors are logged server-side; internal exception messages and stacks are not returned to clients.
- The health response reports process health only. Dependency readiness will be added only when a real dependency exists to check.

## Verification status

- Source reviewed for separation of concerns, environment validation, request correlation and error disclosure.
- Automated tests are included but have **not** been executed in this environment because GitHub cannot be cloned here and npm package installation requires network access.
- The root frontend build/typecheck have not been rerun in this environment.
- No Supabase project or production environment has been contacted or modified.

## Next actions

1. On the development machine, run `cd backend; npm install; npm run typecheck; npm test; npm run build`.
2. Fix any compiler/test findings before proceeding.
3. Generate and commit `backend/package-lock.json` from the successful install.
4. Run the existing root `npm run typecheck` and `npm run build`.
5. Only then mark the backend foundation verified and proceed to Supabase CLI tooling.
