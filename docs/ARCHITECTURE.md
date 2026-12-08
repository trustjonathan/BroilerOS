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
| `/` | Redirect in `src/App.tsx` | Redirect to the farm dashboard |
| `/dashboard` | `DashboardPage` in `src/pages/WorkspacePages.tsx` | Workspace overview derived from the shared user-workspace snapshot |
| `/farm` | `FarmPage` in `src/pages/WorkspacePages.tsx` | Farm, houses and batches from the shared snapshot |
| `/records` | `RecordsPage` in `src/pages/WorkspacePages.tsx` | Searchable, filterable records; newly added records update the session preview |
| `/money` | `MoneyPage` in `src/pages/WorkspacePages.tsx` | Expense and sale totals derived from the same snapshot; preview forms add entries |
| `/knowledge` | `KnowledgePage` in `src/pages/WorkspacePages.tsx` | Search and topic UI; no guides appear until reviewed guide data is supplied |
| `/marketplace` | `MarketplacePage` in `src/pages/WorkspacePages.tsx` | Illustrative listings with search and filters; own listings and enquiry previews share the workspace source |
| `/marketplace/inbox` | `MarketplaceInboxPage` in `src/pages/WorkspacePages.tsx` | Separate received and sent enquiry views; demo enquiries are not sent |
| `/profile/*` | Profile screens in `src/pages/ProfilePages.tsx` | Profile, settings, data export, privacy and saved guides use the workspace source |
| `/admin` | `AdminOverviewPage` in `src/pages/AdminPages.tsx` | Separate admin preview shell with illustrative platform metrics |
| `/admin/health` | `AdminHealthPage` in `src/pages/AdminPages.tsx` | Admin data-source sync, service and app-version indicators; downloadable preview CSV |
| `/admin/farms` | `AdminFarmsPage` in `src/pages/AdminPages.tsx` | Admin data-source farm summary/list, filters and reason-gated support-access preview |
| `/admin/moderation` | `AdminModerationPage` in `src/pages/AdminPages.tsx` | Admin data-source reports/listings; decisions require a reason and only update preview state |
| `/admin/review` | `AdminReviewPage` in `src/pages/AdminPages.tsx` | Admin data-source guide queue with reviewer assignment and veterinary-review publishing gate |
| `/admin/audit` | `AdminAuditPage` in `src/pages/AdminPages.tsx` | Admin data-source audit log, roles and data requests; export is a preview CSV |
| Unknown farmer route | Redirect in `src/App.tsx` | Redirect to the dashboard; unknown admin subroutes redirect to `/admin` |

All farm, record, listing and admin figures are illustrative. The farmer demo source is shared across screens: adding a record, batch, expense, sale, listing, preference, or enquiry updates the current session snapshot; a page reload resets it. Calculations are preview-only. There is no backend, authentication, role enforcement, permanent persistence, listing publication, synchronization, payment processing, or messaging.

## Farmer workspace data source

`src/data/workspace.ts` defines the typed `UserWorkspaceDataSource` contract, shared domain models, and the in-memory `demoUserWorkspaceDataSource`. `src/data/WorkspaceDataProvider.tsx` loads snapshots, exposes source actions, and surfaces load/refresh failures. The provider wraps the user routes in `src/App.tsx`; page components consume `useWorkspaceData()` and do not own fixture collections or network requests. Actions update one shared demo snapshot so records, money, profile, marketplace, and dashboard screens stay consistent during the session.

To connect a future backend, implement `UserWorkspaceDataSource` and inject it through `WorkspaceDataProvider`. Keep API DTO-to-domain mapping in that adapter and preserve explicit loading, action-error, and refresh-error states. The demo adapter is not persistent storage, offline sync, authentication, or an authorization boundary. Some preview-only controls (including reminders, phone sharing, and record sync) are intentionally unavailable as real integrations.

## Admin data source

`src/data/admin.ts` defines the typed `AdminDataSource` contract and the explicitly preview-only `demoAdminDataSource`. `src/data/AdminDataProvider.tsx` injects the source into the admin route tree. Page components request typed screen data and invoke typed actions through that boundary; they do not own fixture datasets or HTTP details. The demo adapter keeps action results in memory and rejects invalid preview actions rather than returning success-shaped fallbacks.

To connect a future backend, implement `AdminDataSource` with the chosen API client and provide that implementation to `AdminDataProvider`. Keep API DTO-to-domain mapping in that adapter. Authentication and authorization must be implemented independently before exposing the routes to real operators; the provider is a data boundary, not a security boundary.

## Language flow

1. The i18n module reads `broileros.language` from local storage.
2. Only `en` and `lg` are accepted; all other values fall back to English.
3. Translation resources are loaded from `src/i18n/locales/en.json` and `lg.json`.
4. The selector calls `changeLanguage()`, updates i18next, and saves the preference.
5. Components use translation keys with `useTranslation()`.

Internal identifiers and future database/API fields must remain language-neutral. Translate only text presented to people.

## Selected future system boundary (not implemented)

```text
Mobile browser / React PWA
        |
        | HTTPS + secure HttpOnly session cookie
        v
Fastify API (TypeScript / Node.js on Render)
        |
        +---- Supabase Auth email/password
        +---- Authentication, CSRF and authorization
        +---- Domain services and repositories
        +---- Request-scoped Supabase JS client
        |
        | Supabase Data API + verified user JWT
        v
Supabase PostgreSQL + grants + RLS
```

The selected backend and database stack is documented in [Backend Roadmap](./BACKEND_ROADMAP.md). The detailed backend directory tree and authentication-to-database lifecycle are in [Backend Structure and Authentication-to-Database Request Flow](./BACKEND_STRUCTURE_AND_AUTH_FLOW.md). This is still a planned architecture; no backend or production authentication flow is implemented. Keep the first release as a modular monolith; microservices are unnecessary for the initial product.

## Future frontend file-to-feature map

| Feature | Expected area (to be created when needed) |
| --- | --- |
| Farm profile | `src/features/farms/` |
| Flock/batch setup | `src/features/flocks/` |
| Daily farm records | `src/features/records/` |
| Broiler calculations | `src/features/calculations/` |
| API client | `src/lib/api/` |
| Shared domain types | `src/types/` |
| Backend modules | `backend/src/modules/` (planned; see backend structure document) |

These are proposed destinations, not existing directories.
