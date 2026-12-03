# BroilerOS initial architecture

## Current shape

```text
Browser / installable PWA
        |
        v
React application (src/main.tsx)
        |
        +---- React Router (src/App.tsx)
        |
        +---- i18next (src/i18n/)
        |       +---- English resources
        |       +---- Luganda resources
        |
        +---- Responsive UI styles (src/styles.css)

Vite build + PWA plugin
        |
        v
Static frontend output
```

## Current route map

| Route | Component | Current purpose |
| --- | --- | --- |
| `/` | `HomePage` in `src/App.tsx` | Product introduction and dashboard link |
| `/dashboard` | `DashboardPage` in `src/App.tsx` | Explicit placeholder for the future farm workspace |
| Unknown route | `HomePage` fallback | Temporary fallback; proper not-found route can be added later |

## Language flow

1. The i18n module reads `broileros.language` from local storage.
2. Only `en` and `lg` are accepted; all other values fall back to English.
3. Translation resources are loaded from `src/i18n/locales/en.json` and `lg.json`.
4. The selector calls `changeLanguage()`, updates i18next, and saves the preference.
5. Components use translation keys with `useTranslation()`.

Internal identifiers and future database/API fields must remain language-neutral. Translate only text presented to people.

## Proposed future system boundary (not implemented)

```text
Mobile browser / PWA
        |
        v
React + TypeScript client
        |
        | HTTPS JSON API
        v
Backend API (technology to be selected after workflow validation)
        |
        +---- Authentication and authorization
        +---- Farm and flock/batch management
        +---- Daily records and calculations
        +---- Reporting
        |
        v
Relational database (PostgreSQL is a candidate, not yet selected)
```

Do not add backend infrastructure until the first farmer workflow and required data have been agreed. Keep the first release as a modular monolith; microservices are unnecessary for the initial product.

## Future file-to-feature map

| Feature | Expected area (to be created when needed) |
| --- | --- |
| Farm profile | `src/features/farms/` |
| Flock/batch setup | `src/features/flocks/` |
| Daily farm records | `src/features/records/` |
| Broiler calculations | `src/features/calculations/` |
| API client | `src/lib/api/` |
| Shared domain types | `src/types/` |
| Backend modules | Decide after backend selection |

These are proposed destinations, not existing directories.
