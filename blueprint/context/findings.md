# Findings

> **Generated file.** The findings ledger: review findings raised by `/audit`
> against the work in progress, each with a durable ID, severity (P0-P3), and
> status. `/implement` marks repaired findings `fixed`, a later `/audit` pass
> moves them to `closed`, and `/complete` refuses to land while any P0 or P1
> finding is `open` or `fixed`, then archives resolved findings with the work
> and resets this file.

### F-15 [P2] open - Session resolution overfetches unused credential fields

**File:** backend/src/auth/session.ts:168-170
**Found:** 2026-12-12 by independent audit (scope: current; lenses: quality, security, performance, tests)
**Why it matters:** `findActive()` selects every session column for normal resolution. The active record mapper discards encrypted access and refresh credential fields, but the database payload and application memory still include that sensitive material on every lookup. This adds avoidable payload and exposure surface.
**Suggested fix:** Select only the registry fields consumed by `mapSessionRow()` and `isAuthSessionActive()` for `findActive()`, and retain a separate narrow credential-only lookup for the refresh path. No current requirement or behavior would be lost.
**Resolution:** Confirmed in the 2026-12-12 fresh review and re-examined in this 2026-12-12 Phase B review; the `select("*")` lookup and mapper behavior remain present.

### F-16 [P2] open - Credential lookup failures revoke otherwise valid sessions

**File:** backend/src/auth/session.ts:267-275; backend/src/auth/request-context.ts:73-142
**Found:** 2026-12-12 by independent audit (scope: current; lenses: quality, security, performance, tests)
**Why it matters:** When no access token is supplied, `getProviderCredentials()` returns `null` for both a missing credential and a credential-query error. `resolveProtectedSession()` treats that same `null` result as refresh failure and revokes and clears the otherwise valid registry row. A transient repository/query failure can therefore destroy a valid session.
**Suggested fix:** Distinguish unavailable credentials or absent credentials from repository errors, preserve the existing row on indeterminate query failure, and add a focused test proving a credential lookup error does not revoke or clear a valid session.
**Resolution:** Confirmed in the 2026-12-12 fresh review and re-examined in this 2026-12-12 Phase B review; `getProviderCredentials()` collapses `error || !data` to `null`, and the missing-token path unconditionally revokes and clears after credentials are unavailable.
