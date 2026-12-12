# BroilerOS - Project Overview

<!-- blueprint:source-hash 3d473207cf0084ba1cae0683bf961a3fb92c87b54e4ae93f084b497f2ee5d9bf -->

Mobile-first farm workspace for broiler farmers in Uganda, with a staged plan to replace UI previews with secure, persistent backend workflows.

## Problem

BroilerOS brings broiler farm operations and related records into one workspace. The current UI is illustrative and not connected to production accounts or storage; the roadmap builds a secure backend in measured, reviewable phases.

## Users

- Broiler farmers in Uganda need accessible farm operations and records.
- Authorized administrators need protected operational and review workflows.
- Marketplace participants are planned; public visibility and buyer access rules are not decided.

## Usage model

- Internet-facing farmer data is commercially sensitive and must be isolated by authenticated account/farm ownership.
- One account may own multiple farms; initial access is owner-only. Shared membership is deferred.
- Email verification is required before private farm use; administrator accounts are invitation-only.
- Enforce deny-by-default authorization, least privilege, request-scoped identity, PostgreSQL RLS, secure sessions, and audit for privileged actions.
- No scale or numeric latency/load target is known. Agree measurable budgets after establishing a baseline.
- SMS, payments, live messaging/delivery, AI advice, subscriptions, and microservices are out of scope unless separately approved.
- Offline write/sync waits for stable online APIs and approved conflict rules.

## Features

1. **Farmer and admin UI previews** - Existing responsive English/Luganda screens and typed data-source boundaries; not live persistence.
2. **Initial Fastify API foundation** - TypeScript service, validated basic environment, health route, safe errors, request IDs, and tests.
3. **Supabase CLI workflow** - Pinned local tooling, config validation, migration workflow, and configuration-validation GitHub Action; application schema migrations are added only as reviewed domain work begins.
4. **Secure API foundation** - Complete request validation, safe errors/logging, security headers, bounded request sizes, and exact-origin CORS configuration. CSRF enforcement and auth-specific rate limits are deferred to Feature 5.
5. **Supabase Auth BFF lifecycle** - Email account lifecycle and server-managed opaque sessions, with CSRF enforcement and auth-specific rate limits once origin/session decisions are approved.
6. **Database access and isolation** - Session registry, domain schema, grants, constraints, request-scoped repositories, RLS, and authorization tests.
7. **Farm and house workflows** - Multi-farm owner onboarding, selection, and farm/house lifecycle.
8. **Batch and daily-record vertical slice** - Batch lifecycle, flock ledger, atomic/idempotent records, and live dashboard/farm/records adapter.
9. **Financial records and summaries** - Expenses, sales, corrections, and calculations after rules are approved.
10. **Profile, privacy, and knowledge** - Persisted preferences, saved guides, privacy requests, and reviewed knowledge publishing.
11. **Marketplace workflows** - Listings and enquiries with approved visibility, identity, ownership, moderation, and privacy rules.
12. **Admin operations and audit** - Permission model, invitation-only access, MFA/recovery policy, durable audit, and approved support/data-request workflows.
13. **Offline capture and synchronization** - Add only after online persistence and conflict behavior are stable and approved.
14. **Performance and pilot readiness** - Agree p95/load budgets, measure and tune, then validate monitoring, backup/restore, rollback, and farmer acceptance.

## Data model

The following are planned domains, not current application tables. Field-level schemas and unapproved relationships must be decided before migrations.

### Account and session

- Account identity and verified-email state are required; Supabase Auth owns email/password credentials.
- Browser sessions use an opaque cookie; provider tokens remain server-side.
- Feature 5a defines a private `broileros_auth_sessions` migration with opaque cookie-hash lookup, active/revoked state, issuance/last-active timestamps, rolling and absolute expiry timestamps, and encrypted provider credential/key fields.
- Exact hosted key custody, restore recovery, and provider-expiry details remain TODO.

### Farm, house, batch, and daily record

- One account may own multiple farms; initial farm access is owner-only.
- Houses belong to farms; batches and daily flock records are planned farm-operation data.
- Exact fields, lifecycle states, batch/house association rules, and record correction semantics are TODO.

### Finance, marketplace, knowledge, and privacy

- Expenses and sales are planned; calculation, correction, and accounting rules are TODO.
- Listings and enquiries are planned; buyer identity, visibility, data exposure, and delivery are TODO.
- Approved guides and saved-guide preferences are planned; sources and publication review rules are TODO.
- Privacy requests are planned; retention and deletion exceptions are TODO.

### Administration

- Admin permissions, audit events, moderation, and data-request operations are planned.
- Permission matrix, MFA/recovery, support-access boundaries, audit fields, and retention are TODO.

Only multi-farm account ownership and initial owner-only farm access are settled data-access rules. Confirm other schema/lifecycle relationships before adding migrations.

## Tech stack

- **React + TypeScript + Vite** - mobile-first PWA frontend.
- **React Router and i18next** - navigation and English/Luganda experience.
- **Node.js 22.23.5 + TypeScript + Fastify** - backend modular monolith and BFF.
- **Supabase Auth + PostgreSQL** - email identity and persistent data with grants/RLS.
- **Supabase CLI SQL migrations** - reviewed schema changes.
- **Render** - selected backend deployment target.

## Monetization

> TODO (confirm): Monetization is undefined; subscription billing is outside the first backend release.

## UI/UX

Preserve mobile-first screens, English/Luganda, usability on low-cost smartphones, and truthful loading/empty/error/unavailable states. Use typed data-provider adapters instead of page-level network logic.

- Farmer workspace: dashboard, farms/batches, records, money, knowledge, marketplace, inbox, and profile/settings.
- Admin preview: health, farms, moderation, knowledge review, and audit.
- Exact route paths are not recorded in the approved project plan.

## Deployment

- Backend target: Render.
- Identity/database: Supabase Auth and PostgreSQL.
- Health path: `GET /health` reports process health only.
- Local backend commands: `npm --prefix backend run build` and `npm --prefix backend run start`.
- Production frontend host, final same-site domains, production environment variable names, storage/notification providers, and production rollout details are TODO.

## Open questions

- Confirm monetization and any legal/compliance obligations before launch.
- Agree supported pilot/load scale and p95/load budgets after baseline measurement.
- Resolve Phase 4 gates: effective email-link expiry, session registry/storage and retention, production JWT/hosting details, admin permissions/MFA recovery, and device-management scope.
- Resolve financial rules, batch/record lifecycle and corrections, marketplace access/privacy, knowledge sources/review, admin support/data requests, media policy, and offline conflict rules before enabling those modules.
- Record exact API/UI route paths in a future feature spec when they are required.
