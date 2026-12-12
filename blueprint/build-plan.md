# BroilerOS Build Plan

Shipped means present in the repository. Preview-only screens are not live backend functionality.

- [x] 1. **Farmer and admin UI previews** - Responsive English/Luganda screens and typed data-source contracts for existing workspace and admin areas.
- [x] 2. **Initial Fastify API foundation** - TypeScript service, validated basic environment, health route, safe error responses, request IDs, and unit/integration tests.
- [x] 3. **Supabase CLI workflow** - Pinned local CLI/config validation, migration workflow, and configuration-validation GitHub Action; no application schema migrations exist yet.
- [x] 4. **Secure API foundation** - Complete request validation, safe errors/logging, security headers, bounded request sizes, and exact-origin CORS configuration. Defer cookie CSRF enforcement and auth-specific rate limits to Feature 5.
- [ ] 5. **Supabase Auth BFF lifecycle** - Registration, email verification, sign-in/out, recovery, email changes, opaque persistent sessions, renewal, revocation, cookie CSRF enforcement, and auth-specific rate limits under the adopted policy and approved origin/session decisions.
  - [x] 5a. **Auth session foundations** - Supabase Auth server setup, opaque HttpOnly session cookies, private session registry and renewal/verification foundations.
  - [ ] 5b. **Account lifecycle** - Registration, email verification, sign-in, sign-out, and verified-email access gates.
  - [ ] 5c. **Recovery and email changes** - Email-only password recovery and authenticated email address changes with safe callback handling.
  - [ ] 5d. **Security enforcement and frontend integration** - CSRF and Origin enforcement, auth-specific rate limits, protected request context, frontend API adapter/session startup, and direct provider/UI states.
- [ ] 6. **Database access and isolation** - Domain schema, grants, constraints, request-scoped repositories, RLS, and cross-account/farm authorization tests.
  - [x] 6a. **Database access foundation** - Request-scoped Supabase access, repository boundary, role/grant design, RLS test harness, and synthetic authorization fixtures.
  - [x] 6b1. **Farm and house domain schema** - Farm and house tables, administrative location references, lifecycle constraints, grants, RLS policies, and cross-account/cross-farm authorization tests.
  - [ ] 6b2. **Batch schema and active-house isolation** - Batch table, active-house concurrency constraint, completion lifecycle, grants, RLS policies, and cross-farm authorization tests.
- [ ] 7. **Farm and house workflows** - Multi-farm owner onboarding, selection, and approved farm/house lifecycle connected through the existing provider boundary.
- [ ] 8. **Batch and daily-record vertical slice** - Batch lifecycle, flock ledger, atomic/idempotent records, and live dashboard/farm/records adapter.
- [ ] 9. **Financial records and summaries** - Expenses, sales, corrections, and authoritative calculations after product rules are approved.
- [ ] 10. **Profile, privacy, and knowledge** - Persisted preferences, saved guides, privacy requests, and source-reviewed knowledge publishing.
- [ ] 11. **Marketplace workflows** - Listing and enquiry persistence with approved visibility, identity, ownership, moderation, and privacy rules; no implied delivery or payments.
- [ ] 12. **Admin operations and audit** - Explicit permission model, invitation-only admin access, MFA/recovery policy, durable audit, moderation, and approved support/data-request workflows.
- [ ] 13. **Offline capture and synchronization** - Only after online persistence, idempotency, and conflict behavior are stable and approved.
- [ ] 14. **Performance and pilot readiness** - Establish owner-approved p95/load budgets, measure and tune, then validate monitoring, backup/restore, rollback, and farmer acceptance.
