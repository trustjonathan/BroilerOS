# BroilerOS

BroilerOS is a mobile-first broiler farm workspace for Uganda. The repository contains React preview screens, a typed frontend data-provider boundary, and a Fastify backend foundation.

## Commands

From the repository root:

- `npm run dev` - start the Vite frontend
- `npm run typecheck` - typecheck the frontend
- `npm run build` - typecheck and build the frontend
- `npm run preview` - preview the built frontend
- `npm run supabase:version` - report the pinned Supabase CLI version
- `npm run supabase:validate` - validate Supabase configuration
- `npm run db:start` - start the local Supabase stack
- `npm run db:status` - inspect the local Supabase stack
- `npm run db:stop` - stop the local Supabase stack
- `npm run db:lint` - lint database configuration and migrations

Backend commands:

- `npm --prefix backend run dev` - start the backend in watch mode
- `npm --prefix backend run typecheck` - typecheck the backend
- `npm --prefix backend test` - run backend unit and integration tests
- `npm --prefix backend run build` - build the backend
- `npm --prefix backend run start` - run the built backend

Database reset is destructive:

- `npm run db:reset` - requires explicit approval before recreating local database state

No combined project-level `Verify` command is configured.

## Proportional engineering

- Preserve established product behavior and make the smallest reversible change that satisfies the current requirement.
- Reuse existing stack patterns, typed provider contracts, route handlers, plugins, tests, and documentation before introducing dependencies or abstractions.
- Ask for material decisions involving security, data loss, hosting, migrations, authentication, payments, or other approved-behavior boundaries.
- Keep network input untrusted, derive ownership and roles on the server, and fail closed.
- Preserve loading, empty, error, unavailable, and refresh states in the frontend.
- Do not add features or fallback behavior outside the active specification.

## Project structure

- `src/` - React + TypeScript frontend
- `backend/src/` - Fastify HTTP service
- `backend/tests/` - backend Node test-runner unit and integration tests
- `docs/` - architecture and product documentation
- `supabase/` - local Supabase configuration and migration workflow

## Coding rules

- Use strict TypeScript and avoid `any`.
- Keep API input and response shapes validated at runtime.
- Keep HTTP/DTO mapping in frontend providers/adapters, not page components.
- Keep request-scoped identity, ownership, authorization, and server-controlled fields on the server.
- Use parameterized database operations and reviewed migrations/RLS boundaries.
- Use existing naming, formatting, package scripts, and test patterns.
- Prefer focused tests for validation, authorization, error behavior, and cross-boundary contracts.
