# BroilerOS Coding Standards

## Stack and structure

- The frontend is React + TypeScript + Vite with React Router and i18next. Keep screens in the existing `src/` layout and preserve English/Luganda support.
- The backend is TypeScript + Node.js + Fastify under `backend/`. Keep HTTP construction, configuration, routes, plugins, and tests in their existing areas; add domain modules only as the documented modular-monolith work requires.
- Supabase CLI configuration and reviewed SQL migrations live under root `supabase/`. Do not add Prisma or a competing database/migration stack.
- Follow existing names, formatting, helpers, and package scripts. Avoid broad refactors and dependencies without a current requirement.

## TypeScript and validation

- Keep strict typing. Avoid `any`; use explicit domain/DTO types and proper narrowing.
- Treat all network input as untrusted. Validate API requests and response shapes at runtime with Fastify route schemas/TypeBox, in addition to TypeScript types.
- Derive user identity, ownership, roles, calculated totals, audit actors, and other server-controlled fields on the server. Never trust these from a request body.

## Frontend/API boundary

- Farmer screens consume `UserWorkspaceDataSource` through `WorkspaceDataProvider`; admin screens consume `AdminDataSource` through `AdminDataProvider`.
- Keep HTTP and DTO mapping in API adapters/providers, not page components. Do not query Supabase directly from browser code.
- Demo adapters are development previews only. Never silently fall back to demo data in live mode or report a write as successful before server confirmation.
- Preserve explicit loading, empty, error, refresh, and unavailable states.

## Security and data access

- Follow `docs/SECURITY_ARCHITECTURE.md`, `docs/PHASE_4_AUTHENTICATION_AND_SESSIONS.md`, `docs/DATABASE_WORKFLOW.md`, and `docs/BACKEND_STRUCTURE_AND_AUTH_FLOW.md` before security, auth, or data-layer changes.
- Fail closed. Authenticate and authorize each protected request; verify resource/farm ownership in application logic and PostgreSQL RLS.
- Use request-scoped, user-authorized Supabase access for ordinary operations. A privileged credential, if approved as necessary, must remain server-only, isolated, narrowly scoped, and audited.
- Use the documented BFF session model. Do not expose provider tokens or secrets to browser storage, logs, source control, or `VITE_*` variables.
- Use parameterized database operations and reviewed transaction/RPC boundaries for multi-row invariants.
- Never enable unapproved support access, admin permissions, messaging, payments, reminders, or other sensitive behavior.

## Database changes

- Create migrations with the pinned Supabase CLI from the repository root. Review SQL, grants, constraints, RLS, indexes, data-loss risk, and backward compatibility.
- Migrations are forward-only once shared. Never edit applied migrations or make undocumented hosted dashboard changes.
- Test migration history and RLS locally before requesting a hosted migration. `npm run db:reset` is destructive to local database state and requires explicit user approval before execution.
- Do not add real farmer data or secrets to fixtures. Use only approved synthetic test data.

## Performance and extensibility

- Keep a modular monolith. Do not introduce microservices, caching, compatibility layers, or abstractions without measured or approved need.
- Bound database reads and response sizes; use pagination and indexes where justified by access patterns. Keep payloads lean and avoid N+1 queries.
- Measure before tuning. No p95/load budget is currently approved; agree measurable targets before treating performance as a release gate.
- Keep domain modules behind clear route/service/repository boundaries and stable typed provider/API contracts so new features do not require page-level network logic.

## Testing and verification

- Frontend test runner is not configured. Do not silently add one; use typecheck/build and focused UI/browser evidence when relevant.
- Backend Node test-runner tests are configured in `backend/tests`. Add focused tests for new validation, domain logic, authorization, error behavior, and transactions; keep the suite non-empty and run the documented backend test command.
- Run the smallest relevant test set, then the frontend/backend typecheck and build commands applicable to the changed area.
- No single combined `Verify` command or general frontend CI check is configured. The existing GitHub Action validates Supabase CLI configuration only.

## Code and comments

- Keep changes surgical and preserve existing behavior. Do not leave unused imports, variables, or commented-out code.
- Prefer small, clear functions and self-explanatory names.
- Comment only non-obvious decisions, constraints, or workarounds. Do not narrate obvious code.
