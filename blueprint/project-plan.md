# BroilerOS Project Plan

## 1. Problem

BroilerOS is a mobile-first farm workspace for broiler farmers in Uganda. It aims to bring farm operations and related records into one usable workspace. The current UI is a preview, not a connected production service.

## 2. Users

- Broiler farmers in Uganda using the farmer workspace.
- Authorized BroilerOS administrators using the admin preview and, in later phases, protected operations.
- Marketplace participants are a planned user group; public visibility and buyer access rules remain undecided.

## 3. Features

- Responsive farmer screens for dashboard, farms/batches, records, money, knowledge, marketplace, and profile.
- Admin preview screens for platform health, farms, moderation, knowledge review, and audit concepts.
- A Fastify API and Supabase-backed account, farm, batch, and record workflows, delivered in security-gated phases.
- Finance, knowledge, marketplace, privacy, and admin capabilities only as their documented product and authorization decisions are approved.

## 4. Data

The planned data domains include accounts and verified email state; server-managed sessions; farms and houses; broiler batches and daily flock records; expenses and sales; marketplace listings and enquiries; profile preferences and saved guides; approved knowledge content; admin permissions, audit events, and privacy requests. These are design requirements, not a claim that production data tables or APIs exist.

## 5. Tech

- Frontend: React, TypeScript, Vite, React Router, i18next, and a PWA.
- Backend: TypeScript, Node.js 22.23.5, and Fastify in a modular monolith.
- Identity/data: Supabase Auth email/password and Supabase PostgreSQL with grants and RLS.
- Browser boundary: Fastify BFF with server-managed opaque HttpOnly sessions; provider tokens stay server-side.
- Schema changes: reviewed Supabase CLI SQL migrations.
- Deployment target: Render for the backend. The production frontend host and final same-site domains are not yet specified.

## 6. Monetization

> TODO (confirm): Monetization, paid plans, and subscription rules are not defined. Subscription billing is explicitly outside the first backend release.

## 7. UI/UX

Keep the existing mobile-first screens and English/Luganda experience. Optimize for low-cost smartphones and clear loading, empty, error, and unavailable states. Backend work should use the existing typed provider seams rather than redesigning pages. Luganda terminology for poultry, health, and finance needs review by fluent speakers and farmers.

## 8. Deployment

The backend deployment target is Render and Supabase is the selected managed identity/database service. Local frontend and backend commands are documented in `AGENTS.md`. The production frontend host, final API/UI domains, production environment variable names, and notification/storage providers remain undecided. Never place secrets in the browser bundle or source control. Health endpoint: `GET /health`; it currently reports process health only.

## 9. Usage model and constraints

- Internet-facing farmer data is commercially sensitive and must be isolated by authenticated account/farm ownership.
- One account may own multiple farms; initial farm access is owner-only. Shared membership remains deferred.
- Security requirements include verified identity, deny-by-default authorization, request-scoped user data access, PostgreSQL RLS, least privilege, secure session handling, and auditable privileged actions.
- Email verification is required before private farm functionality. Admin accounts are invitation-only. SMS is excluded.
- No numerical user/load or latency target is known. Establish measured baselines and agree p95/load budgets before performance acceptance tuning.
- Do not invent poultry targets, health advice, financial formulas, geography data, marketplace policy, notification delivery, or retention rules.
- Offline write/sync is deferred until online flows and conflict/idempotency rules are stable.
- Payment processing, SMS, live messaging/delivery, AI advice, subscriptions, and microservices are out of scope unless separately approved.
- Monetization and legal/compliance obligations: > TODO (confirm) where needed before launch.
