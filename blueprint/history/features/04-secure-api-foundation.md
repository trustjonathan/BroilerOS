# Feature: Secure API foundation
**Status:** verified

**From build-plan:** feature 4
**Build attempt:** 1
**Branch:** feature/secure-api-foundation

## Goal

Harden the existing Fastify HTTP foundation so future routes inherit explicit request-size, origin, response-header, logging-redaction, and error-safety controls. Keep the service usable locally and fail closed when production origin configuration is missing.

## In scope

- Validate an exact-origin `CORS_ALLOWED_ORIGINS` configuration list.
- In development/test, an empty origin list allows no browser cross-origin access. In production, empty or invalid origin configuration prevents startup.
- Configure CORS for listed origins only. Do not reflect arbitrary origins, allow `*`, or enable credentialed requests before cookie sessions exist.
- Add API-appropriate security headers. Do not enable HSTS before the production HTTPS/domain arrangement is confirmed, and do not set a Content Security Policy on JSON API responses as a substitute for frontend policy.
- Set an explicit 1 MiB JSON request-body limit and retain the normalized 413 error response.
- Configure Fastify/Pino redaction for credentials and session-sensitive headers/fields; do not log request bodies.
- Preserve the server-generated request ID, `/health` response, safe error shape, and graceful startup/shutdown behavior.
- Add focused environment and HTTP integration tests, and update directly related backend documentation with actual results and remaining limitations.

## Out of scope

- Authentication, cookies, sessions, provider tokens, or database access.
- CSRF token enforcement and auth-specific rate limits. These move to Feature 5, after the session mechanism and approved origin/session decisions exist.
- Business routes, uploads, request-specific domain limits, global rate-limit thresholds, or response caching.
- Selecting production domain values or enabling credentialed CORS.
- Enforcing frontend CSP or production HSTS before the relevant host/HTTPS policy is known.

## Build loop

- Work on `feature/secure-api-foundation`.
- `workflow.stepReview` is `feature`: review one packet after all implementation steps.
- `workflow.checkpointCommits` is disabled; do not create per-step checkpoint commits.
- Run backend tests, backend typecheck/build, and frontend typecheck/build as applicable. There is no combined `Verify` command.
- Stop for review after the spec. Do not implement from this feature command.

## Build steps

- [x] Add and validate `CORS_ALLOWED_ORIGINS` in backend environment configuration. Accept only canonical origins (scheme, host, optional port), reject wildcard/path/credentials, allow an empty list only outside production, and add an empty safe placeholder to `.env.example`. Add parser tests.
  **Done when:** `npm --prefix backend test` proves valid development origins parse, malformed/wildcard origins fail, and production with no allowed origin fails startup; backend typecheck passes.

- [x] Register Fastify-compatible CORS and security-header plugins in the app, after checking their Fastify 5 compatibility. Allow only configured exact origins and the methods/headers currently needed by the health API; keep credentials disabled. Set a 1 MiB request body limit. Add integration coverage for allowed/disallowed origins, preflight behavior, response headers, and 413 normalization.
  **Done when:** in-process HTTP tests show no wildcard/credential headers, disallowed origins receive no allow-origin header, configured origins receive only the expected headers, API security headers are present, oversized JSON receives the safe 413 response, and `/health` remains unchanged.

- [x] Configure logger redaction for authorization/cookie/set-cookie headers and credential-like values without logging request bodies. Preserve useful sanitized 5xx diagnostics and the current request ID behavior.
  **Done when:** a focused test or captured logger output proves synthetic credentials do not appear in emitted logs, while an unexpected error still logs a request-correlated server-side failure and returns the existing generic client response.

- [x] Update backend setup/limitations documentation and the implementation log to describe the controls actually added, the tests run, and the explicit deferral of CSRF/auth rate limits to Feature 5.
  **Done when:** docs accurately state the configured origin behavior and remaining auth limitations; backend tests, backend typecheck/build, root frontend typecheck/build, and `git diff --check` pass.

## Files / areas

- `backend/package.json` and `backend/package-lock.json` for compatible security plugins and test script coverage.
- `backend/.env.example` and `backend/src/config/env.ts` for origin configuration validation.
- `backend/src/app.ts` and a focused plugin module under `backend/src/plugins/` for CORS, security headers, body limits, and logging configuration.
- `backend/src/plugins/error-handler.ts` to preserve safe error behavior if integration coverage requires a directly related correction.
- `backend/tests/unit/env.test.ts`, `backend/tests/integration/health.test.ts`, and a focused security integration test.
- `backend/README.md`, `docs/BACKEND_FOUNDATION.md`, and `docs/IMPLEMENTATION_LOG.md` for current behavior and verification evidence.

## Data / contracts

- `CORS_ALLOWED_ORIGINS` is a comma-separated list of exact frontend origins, parsed once at startup. No origin is inferred or reflected from a request.
- Production configuration must provide at least one approved origin; development/test may intentionally provide none, which denies cross-origin browser access.
- Credentialed requests remain disabled until Feature 5 implements the cookie session and CSRF contract.
- JSON request bodies are capped at 1 MiB. File uploads are not supported by this feature.
- Logs must not contain request bodies, authorization values, cookies, set-cookie values, passwords, or provider/session tokens.
- Error responses retain the current `{ error: { code, message, requestId } }` contract; internal details remain server-side.

## Testing

- Extend the existing Node.js test-runner suites under `backend/tests`; include any new integration test file in the existing backend test script.
- Cover origin parsing and production startup rejection, exact-origin allow/deny and preflight, absence of wildcard/credential CORS headers, response security headers, body-limit 413 behavior, log redaction, health response, request IDs, and safe unexpected errors.
- Run `npm --prefix backend test`, `npm --prefix backend run typecheck`, and `npm --prefix backend run build`.
- Run `npm run typecheck` and `npm run build` at the repository root to catch frontend regressions.
- Do not start a development server or contact a hosted Supabase/Render environment for this feature.

## Notes for the AI

- Re-read the applicable security and backend docs before implementation; verify exact plugin versions and APIs against Fastify 5 before adding dependencies.
- CORS is not authentication. No current route may be treated as private merely because a browser cannot read its response cross-origin.
- Keep origin values environment-specific. Do not invent production domains or put them in committed secrets/config.
- Do not add CSRF or rate-limit substitutes now. Feature 5 owns token enforcement and auth-specific abuse limits after session storage and origin decisions are approved.
- HSTS, CSP, file-upload policy, and global abuse thresholds remain disabled/unset until their respective hosting or product requirements are approved.
- Update implementation documentation only with behavior and checks actually completed.

## Open questions

- Exact development, staging, and production frontend origins must be approved and supplied as environment configuration before enabling browser access in those environments. Missing production values fail closed; this does not block implementing the allowlist mechanism.

<!-- blueprint:completion {"schemaVersion":2,"specBytes":8056,"specSha256":"aa4195e5b6cf0ae2777f8538c394a6aa1340866e4474c720c4d2b938caae5c5c","branch":"refs/heads/feature/secure-api-foundation","head":"2871849ffc6144a2b9ba295a327836aa5d7480bb","baseRef":"refs/heads/main","baseCommit":"7b85960ed7a03471b7e3e3cca7f2915d73a5dbfc","sourceTree":"7dbe1bdf9cd28d008207c81131e147314ef81a3e","landing":"local-merge","absentOptional":[]} -->

## Independent review

# Independent Review

**Status:** passed
**Target commit:** 2871849ffc6144a2b9ba295a327836aa5d7480bb
**Base commit:** 7b85960ed7a03471b7e3e3cca7f2915d73a5dbfc
**Base ref:** origin/main
**Spec hash:** aa4195e5b6cf0ae2777f8538c394a6aa1340866e4474c720c4d2b938caae5c5c
**Prepared by:** copilot
**Builder model:** unknown (runtime did not expose exact model)
**Requested reviewer:** copilot
**Requested model:** runtime default (exact model not known until reviewer starts)
**Requested execution:** automatic
**Requested at:** 2026-12-11T19:23:56.219+03:00
**Workflow:** regular
**Check required:** yes
**Reviewer adapter:** copilot
**Reviewer model:** unknown (runtime did not expose exact model)
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-11T19:28:08.441+03:00
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** passed

## Commands

- `npm --prefix backend test`: pass — 17 tests passed, 0 failed
- `npm --prefix backend run typecheck`: pass
- `npm --prefix backend run build`: pass
- `npm run typecheck`: pass
- `npm run build`: pass — frontend bundle built; existing chunk-size warning remains
- `git diff --check`: pass
- Live backend probes on `127.0.0.1:3001`: pass — `/health` returned 200; allowed origin received allow-origin, disallowed origin received no allow-origin, and configured-origin preflight returned 204

## Evidence

- Verified HEAD and merge base: HEAD and target both `2871849ffc6144a2b9ba295a327836aa5d7480bb`; merge base of `origin/main` and HEAD is `7b85960ed7a03471b7e3e3cca7f2915d73a5dbfc`.
- Verified raw spec SHA-256 exactly matches `aa4195e5b6cf0ae2777f8538c394a6aa1340866e4474c720c4d2b938caae5c5c`.
- Working diff is limited to `blueprint/context/review.md` and `blueprint/context/findings.md`.
- Reviewed the complete target delta for the secure API foundation, with nearby backend app, environment, route, error-handler, test, package, and documentation contracts.
- Backend integration evidence covers exact CORS allow/deny, preflight, credentials, security headers, 413 normalization, health, safe 404/500 responses, and synthetic log redaction.

## Findings

- F-01 [P3] open — duplicate backend dependency declarations in `backend/package.json`

## Remaining risk

- No P0 or P1 open/fixed finding; F-01 is a P3 manifest-maintenance issue.
- Browser UI evidence is not applicable to this API-only feature.
- Frontend build reports a bundle-size warning; no approved performance budget or release threshold exists for this feature.

## Try it now

1. Start the backend with `npm --prefix backend run dev`.
2. Confirm health with `curl http://127.0.0.1:3001/health` (the API may report `127.0.0.1:3001` after startup).
3. Set an exact local origin in `CORS_ALLOWED_ORIGINS`, then verify allowed and disallowed origins with the live HTTP probes covered by `/audit`; no browser UI is part of this API-only feature.
