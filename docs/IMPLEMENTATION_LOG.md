# BroilerOS implementation log

This document is updated as implementation decisions and code change.

## Product constraints

- Uganda-first broiler farm software.
- Mobile-first installable web application (PWA).
- English and Luganda are first-class languages, switchable by the user.
- Start with useful broiler production records and calculations; expand only after validating the first workflow with farmers.
- Do not represent placeholder pages as completed farm functionality.

## Milestone 0 — Application foundation

**Status:** Implemented in branch `feat/app-foundation`; local build verification still required.

### Delivered

- React + TypeScript + Vite application entry point.
- React Router routes for home and dashboard placeholder.
- i18next translation setup with English and Luganda resource files.
- Language selector; selected language persists in browser local storage.
- Responsive mobile-first styling.
- PWA manifest metadata and auto-update registration through `vite-plugin-pwa`.
- TypeScript strict mode and scripts for type checking/building.
- README with setup instructions and current scope.

### Important files

| File | Responsibility |
| --- | --- |
| `index.html` | Browser document shell and app mount element |
| `src/main.tsx` | React entry point; installs i18n provider and router |
| `src/App.tsx` | Header, navigation, language switcher, routes, placeholder pages |
| `src/i18n/index.ts` | Translation initialization, supported language type, preference persistence |
| `src/i18n/locales/en.json` | English interface strings |
| `src/i18n/locales/lg.json` | Initial Luganda interface strings |
| `src/styles.css` | Global visual system and responsive layouts |
| `vite.config.ts` | Vite, React, and PWA configuration |
| `package.json` | Dependencies and development scripts |

### Verification still required

Run locally after cloning:

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Check that:
1. Home page loads at the Vite local URL.
2. Dashboard route opens.
3. Switching English/Luganda changes visible interface text.
4. Refreshing retains the chosen language.
5. Production build succeeds.
6. Browser application manifest is available in production preview.

### Known limitations

- No API, database, authentication, farm records, or calculations yet.
- Dashboard is deliberately a placeholder.
- Luganda translations are first drafts and require review by fluent speakers and broiler farmers before production.
- PWA manifest is configured; offline data entry and sync are not implemented.
- Font stylesheet currently references Google Fonts; self-host or provide a system-font fallback for deployments where external font access is unavailable.

## Next milestone

Build the first real farmer workflow: create a farm and a broiler flock/batch, record initial placement details, and view a small flock summary. Confirm the exact fields with farmers before designing database tables or business calculations.
