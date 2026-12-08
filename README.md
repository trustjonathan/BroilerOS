# BroilerOS

A mobile-first farm workspace for broiler farmers in Uganda.

## Current status

The repository contains a responsive farmer workspace and admin preview. The UI covers the dashboard, farm and batches, records, money, knowledge, marketplace, profile settings, and six admin screens. Farmer and admin pages read through separate typed data-source contracts, each backed by an explicitly labelled demo adapter.

The frontend is not connected to the API. The farmer demo adapter shares illustrative data across user screens and keeps mutations in memory for the current page session; reloading discards them. The admin demo adapter also keeps preview mutations in memory only. Neither adapter affects real accounts, listings, records, or guides. Authentication, role enforcement, live farm data, authoritative calculations, payments, messaging, and synchronization are not implemented.

The repository now also contains an initial Fastify HTTP foundation under `backend/`. It is not yet connected to Supabase or the farmer/admin data providers.

## Technology

- React + TypeScript + Vite frontend
- React Router
- i18next / react-i18next
- vite-plugin-pwa
- TypeScript + Node.js + Fastify backend foundation
- Supabase Auth/PostgreSQL and Render are selected for later phases; they are not connected yet

## Requirements

- Node.js 22.23.5 (Volta pin) and npm.

## Run locally

Frontend, from the repository root:

    npm install
    npm run dev

Backend:

    cd backend
    npm install
    Copy-Item .env.example .env
    npm run dev

Open the local URLs printed by the development servers.

## Supabase database tooling

The Supabase CLI is pinned to version 3.5.0 through the root npm scripts. The repository contains local project configuration only; no hosted Supabase project is linked, no application tables or RLS policies have been created, and no production database has been changed.

From the repository root:

    npm run supabase:version
    npm run supabase:validate

To run the local Supabase stack, install and start Docker Desktop first:

    npm run db:start
    npm run db:status
    npm run db:reset

The db:reset command is destructive to the local database only: it recreates the local database and replays committed migrations. Do not add a remote reset script. Read [Phase 3 — Supabase CLI and Migration Workflow](./docs/PHASE_3_SUPABASE_CLI_AND_MIGRATIONS.md) before linking or changing any hosted project.

Phase 3 database verification is complete. The explicitly approved reset, startup, status and `npm run db:lint` passed against BroilerOS PostgreSQL on port 55322. Vector cannot reach Docker's log API over IPv6, so centralized local container-log ingestion remains unavailable; this does not block Phase 4 database work. `db:stop` removed the BroilerOS containers and network, while the volumes remained; the stack was subsequently recreated with authorization. Future local resets require explicit approval.

Create a migration from the repository root:

    npm run db:migration:new -- create_descriptive_change

Review the generated SQL, then test it from a clean local database with npm run db:reset. Never edit a migration after it has been applied to a shared environment; add a corrective migration instead.

## Quality checks

Frontend (repository root):

    npm run typecheck
    npm run build

Backend (from `backend/`):

    npm run typecheck
    npm test
    npm run build

## Project structure

    src/                  React/Vite PWA
      i18n/               English and Luganda translations
      App.tsx             responsive workspace shell and routes
      components/         searchable combobox, icons and preview forms
      data/               typed farmer/admin contracts and demo adapters
      pages/              farmer workspace, profile, marketplace and admin previews
      main.tsx            React entry point
      styles.css          responsive UI styles
    backend/              Fastify API (initial foundation only)
      src/config/         environment validation
      src/routes/         health endpoint
      src/plugins/        safe API error handling
      tests/              unit and integration tests
    supabase/             Supabase CLI config and versioned SQL migrations
      config.jsonc        shared, non-secret local Supabase configuration
      migrations/         reviewed, ordered SQL migration history
    docs/                 architecture, security, product and implementation specifications

## Language support

The app starts in English unless a saved Luganda preference exists. The language selector saves the choice in browser storage. Keep translation keys synchronized between en.json and lg.json. Luganda wording is an initial draft and should be reviewed with fluent speakers and farmers before production use, especially for poultry, health, and financial terminology.

## Admin data boundary

Farmer screens depend on `UserWorkspaceDataSource`, injected through `WorkspaceDataProvider`. `src/data/workspace.ts` owns the domain types and the default `demoUserWorkspaceDataSource`; pages consume snapshots and call typed actions instead of owning fixtures or API logic. A future API adapter can implement the contract and be injected without changing page components. Admin screens use the separate `AdminDataSource` and `AdminDataProvider` boundary. Neither contract provides authentication or authorization; those must be implemented independently before connecting real data or actions.

## Product principles

- Mobile-first and usable on low-cost smartphones.
- Designed for broiler production workflows.
- English and Luganda are first-class UI languages.
- Build one useful farm problem at a time.
- Do not treat placeholder screens as implemented farm functionality.

## Backend status

The initial Fastify process is in `backend/`. Its `GET /health` endpoint reports process health only. No authentication, session cookies, Supabase connection, database schema, RLS policies or production business operations are implemented yet. See [Backend Foundation](./docs/BACKEND_FOUNDATION.md) and the [Implementation Map](./docs/IMPLEMENTATION_MAP.md) for the gated sequence and verification requirements.
