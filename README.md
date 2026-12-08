# BroilerOS

A mobile-first farm workspace for broiler farmers in Uganda.

## Current status

The repository contains a responsive, frontend-only farm workspace and admin preview. The UI covers the dashboard, farm and batches, records, money, knowledge, marketplace, profile settings, and six admin screens. Farmer and admin pages read through separate typed data-source contracts, each backed by an explicitly labelled demo adapter.

This is not connected to a backend. The farmer demo adapter shares illustrative data across user screens and keeps mutations in memory for the current page session; reloading discards them. The admin demo adapter also keeps preview mutations in memory only. Neither adapter affects real accounts, listings, records, or guides. Authentication, role enforcement, live farm data, authoritative calculations, payments, messaging, and synchronization are not implemented.

## Technology

- React + TypeScript
- Vite
- React Router
- i18next / react-i18next
- vite-plugin-pwa

This is a frontend-only application. Backend and database work remain out of scope until the farmer workflows and required data are agreed.

## Requirements

Node.js 20.19+ or 22.12+, and npm.

## Run locally

    npm install
    npm run dev

Open the local URL printed by Vite.

## Quality checks

    npm run typecheck
    npm run build

## Project structure

    src/
      i18n/
        locales/       English and Luganda translations
        index.ts       language initialization and persistence
      App.tsx          responsive workspace shell and routes
      components/      searchable combobox, icons and preview forms
      data/            typed farmer and admin data-source contracts and demo adapters
        WorkspaceDataProvider.tsx  injectable farmer source provider
        workspace.ts  farmer domain models and in-memory demo adapter
        AdminDataProvider.tsx  injectable admin source provider
        admin.ts       admin models, demo adapter and preview data
      pages/           farmer workspace, profile, marketplace and admin previews
      main.tsx         React entry point
      styles.css       responsive UI styles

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
