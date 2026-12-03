# BroilerOS

A mobile-first farm workspace for broiler farmers in Uganda.

## Current status

The repository is at the application-foundation stage. This milestone establishes the web app, navigation, English/Luganda language switching, and installable PWA metadata. Farm records, calculations, authentication, and the API are not implemented yet.

## Technology

- React + TypeScript
- Vite
- React Router
- i18next / react-i18next
- vite-plugin-pwa

This is a frontend-only foundation. We will add the backend and database after the first UI milestone is running locally.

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
      App.tsx          app shell and routes
      main.tsx         React entry point
      styles.css       global responsive styles

## Language support

The app starts in English unless a saved Luganda preference exists. The language selector saves the choice in browser storage. Keep translation keys synchronized between en.json and lg.json.

Luganda wording is an initial draft and should be reviewed with fluent Luganda-speaking farmers before production use, especially for poultry, health, and financial terminology.

## Product principles

- Mobile-first and usable on low-cost smartphones.
- Designed for broiler production workflows.
- English and Luganda are first-class UI languages.
- Build one useful farm problem at a time.
- Do not treat placeholder screens as implemented farm functionality.
