# BroilerOS Farmer Onboarding and Guided Product Tour

**Status:** Product/UX specification — planned, not implemented  
**Repository:** `trustjonathan/BroilerOS`  
**Audience:** Farmers using the farmer workspace; English and Luganda  
**Scope:** Account entry, first-farm setup, farm selection, first-batch guidance, and a guided tour of every farmer-facing workspace feature.

---

## 1. Purpose and principles

Onboarding must help a farmer reach a useful, understandable workspace without feeling like they are completing a long registration questionnaire. The guided tour must then teach the farmer how to move around BroilerOS and use the features that are actually available.

The experience has two connected but distinct parts:

1. **Setup onboarding:** establish the account, verify the email, create/select a farm, and optionally enter the first operational details.
2. **Product tour:** a guided walkthrough of the farmer workspace, explaining navigation, screens, actions, settings and important limitations.

Design principles:

- Mobile-first; most farmers may use a phone, and the tour must work on narrow screens.
- English and Luganda from the beginning. The selected language must be respected by every onboarding and tour step.
- Short, plain language. Explain unfamiliar terms such as batch, live weight and price basis in context.
- Show, explain and let the farmer decide. Do not force a tour step to create a record, batch, expense, sale, listing or enquiry.
- The farmer can skip, pause, close, resume and replay the tour.
- A farmer can leave onboarding and return later without losing completed setup data.
- Never use sample values as if they are the farmer's real data.
- Do not claim a feature is live when the current preview only demonstrates it.
- Do not invent poultry advice, targets, vaccination schedules, mortality thresholds or financial formulas.
- Do not make tour completion a condition for accessing normal app features.
- Avoid asking for information already captured in account registration or farm setup.
- Explain why optional information is useful and what is visible to other users before requesting it.

## 2. Current application surface covered by the tour

The current farmer app routes in `src/App.tsx` are:

| Route / area | What the farmer can learn |
|---|---|
| `/dashboard` | Farm overview, active batch, flock summary, progress, upcoming tasks, recent activity and shortcuts |
| `/farm` | Farm summary, houses, house capacity/use, active and completed batches, and starting a batch |
| `/records` | Production record history, record categories, search, filters and batch-specific record view |
| `/money` | Recorded expenses, recorded sales, UGX totals and displayed balance |
| `/knowledge` | Search, topics, reviewed guide metadata, reading a guide and saving it |
| `/marketplace` | Browse listings, search/filter by district, quantity, availability and price basis; own listings; create a listing |
| `/marketplace/inbox` | Received and sent enquiries |
| `/profile` | Account overview, account summary, profile navigation and sign-out entry |
| `/profile/edit` | Edit farmer details and the current farm display information |
| `/profile/settings` | Theme, language, weight unit, reminder preferences and enquiry reply preference |
| `/profile/data` | Data summary, unsynced-record preview/retry state, CSV export, saved-guide removal and account deletion entry |
| `/profile/privacy` | Phone-sharing preference, blocked people, reports and policy links |
| `/profile/saved` | Saved guides and links back to the knowledge library |
| App shell | Main navigation, current farm label, notification area, language selector, responsive mobile navigation |

The admin workspace is not part of the farmer's first-run tour. It has a separate access model and must not be exposed as a farmer feature.

**Important current-state caveat:** the repository is currently a frontend-only preview with in-memory demo adapters. Authentication, farm creation, persistent records, production notifications, actual offline sync, live messaging, publishing, payment processing and account deletion are not implemented. Tour copy must be adapted to the real implementation state at release and must never promise preview behavior as a live service.

## 3. Onboarding journey

### Stage A — Welcome and language

**Goal:** orient the farmer and make the app understandable before asking for details.

Screen content:
- Welcome to BroilerOS.
- Short explanation: a workspace for organising broiler farms, tracking flock activity, recording costs and sales, learning, and connecting with buyers.
- Language choice: English or Luganda. Preselect the saved/browser preference if available; allow an immediate switch.
- Actions: Continue, Sign in, and language switch.
- A concise note that the farmer can change language later in Settings.

Do not begin the tour before the farmer has entered the authenticated workspace.

### Stage B — Create account / sign in

For a new farmer:
1. Enter name, email and password.
2. Submit registration.
3. Show a clear email-verification-required screen.
4. Explain the verified link expiry configured for the active environment. The
   adopted target is 24 hours, but do not claim that Supabase enforces this
   until the local and hosted behavior has been inspected and tested.
5. Provide a resend action with rate limits and a safe confirmation message.
6. After successful verification, establish the approved persistent session and continue to farm setup.

For a returning farmer:
1. Sign in using email/password.
2. Restore the valid server-managed session across browser restarts.
3. Continue to the farm selector if the account owns multiple farms, or the appropriate first-farm state if it owns none.

Security requirements:
- Admin accounts remain invitation-only.
- Public registration must never accept a user-selected admin role.
- Unverified users may access public information only; they cannot create farms or access private farm records.
- Password recovery is email-only; no SMS.
- Do not reveal whether an email exists in password-recovery responses.
- The browser must not receive Supabase access/refresh tokens; the approved server-managed HttpOnly cookie policy applies.
- Do not implement an onboarding-specific authentication shortcut that bypasses the approved session and CSRF model.

### Stage C — Farm setup

**Goal:** create the first farm as a distinct owned workspace. One account may own multiple farms.

**Approved first-farm fields:** farm name (required), district/city (required), optional sub-county/division/town council, optional parish/ward, optional village/cell, and optional short description (maximum 500 characters). Region/sub-region are derived from the selected district/city using a maintained UBOS administrative-unit dataset. Account phone details are not duplicated into farm setup; public contact sharing remains a separate consent-controlled preference. See [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md) for exact field validation and source handling.

Do not require:
- House count or house details before a farmer can create the farm. **Approved decision: a farm may be created with zero houses.** House creation is an optional next step, not a farm-creation prerequisite.
- Chicks, batch, breed/strain, vaccination plan or production targets during farm creation.
- Farm photos or buyer listing content at this stage.

After creation:
- Assign ownership on the server from the verified authenticated identity; never accept `ownerUserId` from the browser.
- Show the new farm in the farmer's farm list.
- Select it as the active workspace for this session.
- Load a workspace snapshot scoped to that farm.
- Keep the user-level profile separate from farm-specific details.
- If farm creation succeeds but workspace loading fails, show a recoverable error and a retry action; do not create a duplicate farm on retry.

**Approved decision:** a farm may initially have zero houses. The farmer can complete farm creation and enter the workspace immediately, then add houses later. A batch must not be created until a valid house exists if the final batch-to-house relationship requires one; the UI must explain this prerequisite rather than create a placeholder house.

**Resolved for first-release setup:** required and optional farm fields, Uganda administrative-unit hierarchy, derived region, and separate house-creation workflow are defined in [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md). Farm archive/deletion, ownership transfer, active-farm persistence across devices, and later public-contact policy remain separate decisions.

### Stage D — Farm setup checklist

The approved house workflow is separate from farm creation: after the farm exists, the farmer may add a house immediately or defer it. House creation asks for a required house name and optional planned bird capacity; the farmer can add houses one at a time. See [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md).

After the farm exists, show a dismissible checklist. It is guidance, not a hard gate:

1. Confirm farm name and location.
2. Add farm houses (if the house-management workflow is available).
3. Create a broiler batch when the farmer is ready to place birds.
4. Record the first farm activity.
5. Review the dashboard.
6. Explore money, knowledge and marketplace when relevant.

Each item must show one of: Not started, In progress, Completed, or Not now. Completion is based on an actual persisted action, not merely opening a page. The farmer may dismiss the checklist and reopen it from a help/onboarding entry.

Do not ask a farmer to create a fictitious batch just to make the dashboard look populated. A farm with no houses and/or no active batch is a valid state and should have a helpful empty state. House creation is an optional next step; batch creation must wait until a valid house exists where required by the final domain model.

### Stage E — Optional first-batch setup

Offer this only after the farmer has created a farm and understands that a batch represents a group of birds placed into a house for a production cycle.

Explain the fields in plain language:
- Batch name: a label the farmer recognises.
- Placement date: when the chicks were placed.
- Initial chicks: the number placed.
- House: which house contains this batch.
- Target sale date: optional planning date, not a guaranteed or system-prescribed target.
- Strain and supplier: only if the current product form supports storing them; optional fields must not be silently discarded.

If there are no houses, explain that the farmer must add a house before creating a batch if the approved domain model requires every batch to belong to a house. Do not block access to the farm workspace. Do not fabricate a default house.

If the farmer chooses “Do this later”, continue to the dashboard with a no-active-batch explanation.

### Stage F — Introduce the tour

Before the tour starts, explain:
- It will take the farmer around the main areas of the app.
- It does not change farm data.
- It can be paused or skipped.
- It can be replayed from Help / Take a tour.
- Some screens may be empty until the farmer records real activity.

Actions: Start tour, Not now.

## 4. Guided tour behavior

### 4.1 Navigation model

Use a guided, anchored coach-mark/popover that highlights one actual interface element at a time. The tour should navigate between routes itself; the farmer should not have to hunt for the next screen.

Every step contains:
- Step title.
- Short explanation (one or two sentences).
- Optional “Why this matters” sentence.
- Current progress (for example, 3 of 12).
- Back, Next, Skip, and Close/Pause controls as appropriate.
- A “Learn more” link only where a relevant help article exists.

On desktop, position the explanation near the highlighted control without covering it. On mobile, use a bottom sheet or compact anchored panel that keeps the highlighted control visible and does not trap the farmer away from navigation.

### 4.2 Route movement

- Tour navigation must use the app router, not full page reloads.
- Wait until the target route and element are mounted before showing the highlight.
- If the target element is absent because a feature is unavailable or data-dependent, skip that step with a safe fallback; never leave a broken overlay.
- Scroll the target into view with reduced-motion preference respected.
- Recalculate anchor position on resize, orientation change and scroll.
- Avoid spotlighting elements behind a modal or inaccessible mobile navigation.
- If a farmer manually navigates away, offer Resume tour / Exit tour rather than fighting their navigation.
- If the farmer refreshes or closes the app, restore the tour at a safe checkpoint when they return, unless they had chosen to exit.
- Do not auto-open the tour repeatedly after the farmer has dismissed it.

### 4.3 Accessibility and usability

- Keyboard: Tab/Shift+Tab controls, Enter/Space actions, Escape pauses/closes.
- Screen readers: announce step title, description and progress; mark the tour dialog appropriately.
- Focus moves into the tour panel and returns to the original control when the tour closes.
- Ensure highlighted controls retain adequate contrast and are not hidden behind the overlay.
- Respect reduced-motion preferences.
- Do not rely on color alone to communicate the current step.
- Large touch targets and readable text on small screens.
- Do not block normal use of the highlighted screen; the farmer may close the guide and perform the action independently.

### 4.4 Progress and persistence

Store onboarding state separately from farm business records:
- Account-level onboarding version and whether welcome/account setup is complete.
- Per-user tour completion/dismissal status and last completed step.
- Optional per-farm checklist status if the checklist genuinely differs by farm.
- Do not store private farm data in local storage as a shortcut.
- Server persistence should be authoritative when the backend exists; local state may be a temporary UI cache only.
- Version the tour. If the tour changes materially, offer “What’s new” or a replay without forcing the entire onboarding journey again.
- Provide a Help / Take a tour entry point from the workspace shell and profile/help area.

## 5. Farmer-facing tour route and script

The following is the proposed first-run sequence. The spoken-style copy is written in English first. Luganda copy must be translated naturally, then reviewed by fluent Luganda speakers and broiler farmers; do not machine-translate poultry terminology without review.

### Step 1 — Welcome to your workspace

**Route:** Dashboard  
**Anchor:** Page heading / workspace shell

**Guide says:**
“Welcome to BroilerOS. This is your farm workspace. We will take a short walk through the main areas so you know where to find your farm information, daily records, money, learning materials and marketplace. You can stop this tour at any time.”

**Farmer can do:** Start, skip or close the tour.

### Step 2 — Your farm selector

**Route:** Dashboard  
**Anchor:** Current farm control in the top bar

**Guide says:**
“This shows the farm you are currently working in. If you manage more than one farm, use this selector to switch between them. Each farm has its own houses, batches, records, expenses, sales and listings. Always check the farm name before entering information.”

**Implementation dependency:** Multi-farm selector and farm list/create workflow are approved product requirements but are not yet implemented. Do not show this step as an active control until it exists. Before then, explain the current farm label without claiming it is switchable.

### Step 3 — Dashboard overview

**Route:** Dashboard  
**Anchor:** Active batch card and flock summary

**Guide says:**
“This page gives you a quick view of the selected farm. When you have an active batch, you can see its progress and the main flock figures here. The figures depend on information recorded for that batch, so keep your records up to date.”

**Explain the cards:**
- Birds alive: current recorded live flock count.
- Losses: recorded losses and the displayed percentage.
- Feed used: recorded feed use represented by the current data model.
- Average weight: the latest supported weight information and sample count where available.

**Safety note:** Do not describe preview/sample figures as real. Do not present an unapproved metric as a veterinary recommendation or target.

### Step 4 — Upcoming tasks and recent activity

**Route:** Dashboard  
**Anchor:** Next Up and Recent Activity sections

**Guide says:**
“The Next Up area shows tasks or reminders available for your workspace. Recent Activity helps you find the latest entries without opening the full records page. If either section is empty, it may simply mean there is no data yet.”

**Dependency:** Task generation and actual reminder delivery are not fully specified. Never promise a reminder will be sent unless the relevant server-side notification feature is implemented and enabled.

### Step 5 — Farm, houses and batches

**Route:** Farm  
**Anchor:** Farm summary, house cards and batch list

**Guide says:**
“Open Farm when you want to see the structure of this farm. Houses represent the places where birds are kept. A batch represents birds placed together for a production cycle. You can review which houses are in use and which batches are active or completed.”

**Explain actions:**
- Review farm name and location.
- Review houses and capacity.
- Open a batch's records.
- Start a new batch only when the farmer has actually placed birds and the correct house is selected.

**Dependency:** House create/edit controls and exact house setup fields need to be confirmed against the final screen/API contract. Do not claim that a missing action is available.

### Step 6 — Daily records

**Route:** Records  
**Anchor:** Record Today button, category filters and search

**Guide says:**
“Use Records to keep a history of what happens on the farm. You can find entries by date, category or search text. Choose the correct batch when recording an activity so the information belongs to the right production cycle.”

**Explain supported record categories:**
- Mortality/losses.
- Removals.
- Feed purchase and feed use.
- Weight measurements.
- Health activity such as vaccination, treatment, observation or veterinary visit.
- Water records.
- Notes.

**Guide says before a new entry:**
“Enter what happened, when it happened, and the quantity or details requested. Check the date, unit and batch before saving. If you are unsure about a health decision, use qualified veterinary guidance; this record form is for recording activity, not diagnosing birds.”

**Dependency:** The current form does not explicitly expose batch selection in the existing contract. Do not instruct farmers to choose a batch until that is added and validated. Production records must never be silently assigned to the first active batch.

### Step 7 — Money: expenses and sales

**Route:** Money  
**Anchor:** Summary cards, Add expense and Add sale

**Guide says:**
“Money helps you record what you spend and what you receive from sales. Add expenses such as feed, transport, labour or other farm costs. Record a sale when birds are sold, including the quantity, price and payment status.”

**Explain summary:**
- Spent: sum of recorded expenses.
- Sales: sum of recorded sale entries.
- Balance: the displayed difference between recorded sales and recorded expenses.

**Important clarification:**
“This is a record-keeping view. A sale marked Paid is a status you recorded; it does not mean BroilerOS processed or verified a payment. Check entries carefully and keep supporting records.”

**Dependency:** Receipt upload, expense-to-batch association, sale calculation and financial correction rules require backend/domain confirmation. Do not promise accounting, tax, profit, payment processing or mobile-money integration.

### Step 8 — Knowledge library

**Route:** Knowledge  
**Anchor:** Search, topic chips and featured guide

**Guide says:**
“Knowledge is where you can find learning material about poultry production and farm management. Search for a topic or browse the categories. Open a guide to read it, and save useful guides so you can find them again.”

**Explain guide metadata:**
“Check the source and review information shown with each guide. A guide should only be presented as reviewed when its review status and source are verified.”

**Dependency:** Only published, reviewed content should appear. If there are no guides yet, explain that the library is being prepared rather than inventing content.

### Step 9 — Marketplace: browse birds

**Route:** Marketplace  
**Anchor:** Search and filter controls

**Guide says:**
“Marketplace helps farmers discover birds offered by other farms. You can search listings and narrow results by district, available date, quantity and price basis. Check the listing details carefully and contact the seller if you need clarification.”

**Explain price basis:**
- Per bird.
- Per kilogram live weight.
- Per kilogram dressed weight.

“Compare like with like. A price per bird is not directly the same as a price per kilogram.”

**Privacy note:** Show only information the listing owner has chosen and is permitted to make public.

### Step 10 — Marketplace: create and manage your listing

**Route:** Marketplace, My Listings scope  
**Anchor:** Sell birds action and My Listings link

**Guide says:**
“If you want to offer birds for sale, create a listing with an accurate title, quantity, price, price basis, location and availability date. Add an average weight only when you have a reliable measurement. Review the details before publishing.”

**Important:** The existing preview form does not yet implement real photo storage or server publication. Do not claim that photos have uploaded or a listing is publicly live until the backend confirms it.

### Step 11 — Marketplace inbox

**Route:** Marketplace Inbox  
**Anchor:** Received and Sent tabs

**Guide says:**
“The inbox separates enquiries you receive from enquiries you send. Open an enquiry to review the message and the contact details available to you. Be careful with personal information and confirm details directly before making a business arrangement.”

**Dependency:** Actual message delivery, reply workflow, notification delivery, spam controls and buyer identity requirements remain separate product/backend decisions. Do not claim that an enquiry has been delivered externally merely because it appears in a preview.

### Step 12 — Your profile

**Route:** Profile  
**Anchor:** Profile summary and profile sections

**Guide says:**
“Your profile contains your account information and links to settings, data, privacy and saved guides. Keep your details accurate, but remember that your personal account and each farm are different things. If you operate more than one farm, changing one farm's details should not accidentally change another farm.”

**Implementation note:** The current profile edit form combines farmer and single-farm display fields. Multi-farm implementation must separate user-level profile fields from farm-level details.

### Step 13 — Settings and language

**Route:** Profile Settings  
**Anchor:** Appearance, Language, Units and Reminders

**Guide says:**
“Choose the app appearance you prefer, switch between English and Luganda, and select the weight unit you are comfortable using. Review reminder and enquiry preferences here. You can return and change these choices later.”

**Explain:**
- Theme: light, dark or system.
- Language: English or Luganda.
- Weight display: kilograms or grams.
- Currency: UGX in the current interface.
- Reminder and enquiry preferences: preferences only; delivery depends on supported server features.

### Step 14 — Your data

**Route:** Profile Data  
**Anchor:** Data summary, download and attention sections

**Guide says:**
“This area helps you review the data associated with your workspace. Where available, you can download your records as a CSV file, review entries that need attention, and manage saved guides. Always keep a copy of important farm records.”

**Important:** The current preview's storage usage is not measured, record retry is not a live sync guarantee, and account deletion is not implemented. Never imply a deletion request has been completed when it has not.

### Step 15 — Privacy and safety

**Route:** Profile Privacy  
**Anchor:** Phone sharing, blocked people and reports

**Guide says:**
“Use these controls to manage how your phone contact information is shared and to review people you have blocked. Think carefully before sharing personal contact details with buyers or other users. If you see a reporting or policy action that is not yet available, we will tell you clearly.”

**Dependency:** Phone-sharing enforcement, reporting workflow, terms and privacy policy links must be connected to real server/product behavior before being described as operational.

### Step 16 — Saved guides

**Route:** Saved Guides  
**Anchor:** Saved guide list

**Guide says:**
“Your saved guides are collected here. Open one to continue reading, or remove it from your saved list when you no longer need it. You can always return to Knowledge to discover more material.”

### Step 17 — Finish

**Route:** Dashboard  
**Anchor:** Dashboard heading / tour completion panel

**Guide says:**
“You have completed the BroilerOS tour. You do not need to learn everything today. Start with the farm and batch information you know, record activities as they happen, and return to this tour whenever you need a reminder. Welcome aboard.”

Actions:
- Finish tour.
- Replay from beginning.
- Open the setup checklist.
- Return to dashboard.

## 6. Contextual mini-guides

The full tour should be complemented by short, optional help tips near complex actions. These must not repeatedly interrupt the farmer.

Recommended contextual guides:
- Creating a farm: what makes a separate farm workspace.
- Adding a house: what capacity means and whether it is optional.
- Creating a batch: why placement date, initial count and house matter.
- Recording mortality: difference between mortality and removal; do not diagnose.
- Recording weight: units and sample count; do not infer a flock average from an invalid sample.
- Recording feed: distinguish feed purchased from feed consumed.
- Adding an expense: category, amount and description.
- Recording a sale: quantity, unit price, total weight, price basis and payment status.
- Creating a marketplace listing: price basis, availability and public information.
- Enquiries: privacy and safe contact practices.
- Changing farms: warning that all subsequent farm-scoped entries apply to the newly selected farm.
- Offline/connection state: explain whether a change is saved, pending, failed or not available; never label an unsaved entry as synced.

Each contextual guide must be one or two short sentences with a “Learn more” option. Do not display the same tip every time the farmer opens the page; use a dismissible/versioned state.

## 7. Tour content data model (proposed)

Keep tour copy out of page components. Use a language-neutral step definition with translated title/body resources.

Conceptual step fields:
- `tourId`
- `version`
- `stepId`
- `route`
- `anchorKey` (stable semantic identifier, not a brittle CSS selector)
- `titleKey`
- `bodyKey`
- `whyKey` (optional)
- `nextStepId`
- `previousStepId`
- `availabilityPredicate` (feature/data readiness)
- `optional`
- `completionRule` (normally explicit tour navigation, never business-data mutation)

Use stable `data-tour` anchor attributes on actual UI elements. Do not use generated class names or text matching as the only anchor.

Proposed progress states:
- not_started
- in_progress
- paused
- skipped
- completed

The tour's progress state is not farm business data and must not alter production records.

## 8. Proposed technical ownership

| Concern | Responsibility |
|---|---|
| Account registration/sign-in/verification | Supabase Auth through the Fastify BFF and approved server session |
| Farm creation/ownership | Fastify farm service; owner identity derived from verified session |
| Farm list/selection | Farmer workspace context/provider; selected farm is a context selector, not authorization |
| Farm-scoped data | API and PostgreSQL RLS enforce ownership on every request |
| Onboarding progress | Account-scoped onboarding state; optionally farm-scoped checklist state |
| Tour definitions/copy | Frontend i18n resources and typed tour configuration initially |
| Tour overlay/navigation | Reusable frontend tour controller/component; React Router route navigation |
| Feature availability | Explicit capability/readiness state from app configuration/API; do not infer from whether sample data exists |
| Help articles | Knowledge module, only when reviewed/published content exists |
| Notifications/reminders | Server-enforced eligibility and delivery; channel/provider still undecided, SMS excluded |

The active farm ID may be persisted as a convenience preference, but every API request must revalidate ownership. It is not an access token.

## 9. Proposed frontend implementation shape

Do not create this code until the onboarding and tour behavior has been reviewed against the live provider/auth contracts.

Potential files:
- `src/features/onboarding/OnboardingFlow.tsx` — orchestrates welcome, account handoff, farm setup and checklist.
- `src/features/onboarding/FarmSetupForm.tsx` — validates and submits farm fields.
- `src/features/onboarding/OnboardingChecklist.tsx` — optional first-use tasks.
- `src/features/tour/TourProvider.tsx` — tour state, start/pause/resume/skip/finish.
- `src/features/tour/TourOverlay.tsx` — accessible anchored guidance panel.
- `src/features/tour/tourSteps.ts` — ordered step definitions and route/anchor metadata.
- `src/features/tour/useTourAnchor.ts` — waits for and tracks a stable target.
- `src/features/tour/HelpEntryPoint.tsx` — replay/help entry.
- `src/i18n/locales/en.json` and `src/i18n/locales/lg.json` — all user-facing onboarding/tour copy.

The exact folder layout is a proposal, not an instruction to create files immediately. Keep page components focused on page content; do not scatter tour logic across every page.

## 10. Acceptance criteria

### Onboarding
- A farmer can register, verify email and establish a persistent session using the approved auth flow.
- An unverified farmer cannot create a farm or access private farm data, including through direct API calls.
- A verified farmer can create a first farm with zero houses and no batch; adding a house is an optional follow-up.
- A farmer can own multiple farms and explicitly select the active farm.
- Farm creation is idempotent or safely protected against duplicate submissions.
- A farm creation success followed by a workspace-load failure can recover without duplicate creation.
- Optional setup can be skipped and resumed.
- English/Luganda selection is preserved through every stage.
- Onboarding never requires fake production data.

### Tour
- The tour can start, pause, resume, skip, close and replay.
- The tour automatically navigates to each relevant route and waits for the correct anchor.
- Missing/disabled features are skipped or explained honestly; no broken overlay remains.
- The tour adapts to desktop/mobile and works with keyboard and screen readers.
- A farmer's progress survives refresh/session restart when backend persistence is available.
- Tour completion never blocks use of the app.
- The guide script accurately describes the actual feature state and does not promise unavailable behavior.
- Tour copy is available in English and reviewed Luganda.
- The farmer can reach Help / Take a tour after initial onboarding.

### Multi-farm safety
- Switching farm changes the workspace snapshot and all farm-scoped lists.
- No stale data from the previous farm remains visible after switching.
- Every mutation uses explicit active-farm context or explicit farm identifiers and the server validates ownership.
- Changing a farm ID in a request cannot expose another farmer's data.
- No shared membership/collaboration is implied by the tour; that capability remains deferred.

## 11. Settled product decisions and release-verification gates

The first-release farm and house product decisions are settled in [Farm and House Setup Specification](./FARM_SETUP_SPECIFICATION.md). In particular:

- Farm creation and first-house creation are separate; zero-house farms are valid.
- Farm archive/restore is supported; hard deletion and ownership transfer are not.
- Active farm selection is remembered per device/browser and revalidated by the server. A new device with multiple farms shows a picker.
- Houses can be renamed and have planned capacity updated; they are archived rather than deleted or merged.
- A house can contain at most one active batch. The previous batch must be explicitly completed before a new one starts; enforce this in PostgreSQL under concurrent requests.
- First-batch setup is optional after farm creation, offered from the checklist/dashboard only when a house exists.

### Tour content truthfulness gates

The guide must not promise a capability simply because a route or preview control exists. Before enabling each tour step, verify its live behavior and server enforcement.

- **Core workspace:** explain farm selection, dashboard, houses/batches, records, money, profile and settings only to the extent those functions are connected to authoritative persisted data.
- **Dashboard metrics:** describe figures as calculated from recorded facts; explain missing-data states. Do not present demo/sample values, unapproved targets, veterinary advice or inferred calculations as authoritative.
- **Tasks and reminders:** describe reminders as delivered only after server-side eligibility, scheduling and delivery are implemented and tested. A local preference toggle alone is not proof that a reminder is sent.
- **Marketplace and enquiries:** enable these tour steps only when listing creation, publishing/pausing, enquiry creation, ownership checks and privacy protections work end-to-end. Otherwise hide the steps or label the feature as not yet available; do not imply buyers can contact farmers.
- **CSV/export, offline behavior, reports, privacy/phone sharing and account deletion:** explain only verified controls and their actual effects. Do not claim offline writes are synced, phone numbers are protected by consent, or accounts can be deleted until those paths are implemented and tested.
- **Knowledge:** call guides reviewed/published only when editorial review and publication state are enforced; do not invent veterinary guidance or disease/vaccination advice.
- **Admin:** keep administrator pages and internal moderation workflows out of the farmer tour.

Feature readiness must come from explicit product capability/configuration, not the presence of demo data or a page route. A disabled capability must not leave a broken tour anchor or dead-end overlay.

### Language and field validation

English is the source language for initial tour copy. Luganda translations must be reviewed by fluent Luganda speakers and broiler farmers for natural phrasing and correct poultry/financial terminology. Do not machine-translate specialist terms and publish them without review. Test the translated UI at mobile widths and with actual users before release.

## 12. Implementation sequence and gate

1. Approve the onboarding flow and resolve the decisions in section 11.
2. Reconcile the flow with the farm database model, authentication callback and provider contract.
3. Add farm list/create/select and farm-scoped workspace context to the typed provider contract.
4. Implement account/auth route guards and first-farm setup only after auth/session foundations pass.
5. Implement the checklist and tour engine as a separate frontend feature.
6. Add stable tour anchors to the actual pages and test every route at desktop and mobile sizes.
7. Add English copy, then reviewed Luganda copy.
8. Run end-to-end tests for new account, returning account, no farm, one farm, multiple farms, no active batch, interrupted onboarding, skipped tour and replay.
9. Validate the tour with real broiler farmers before release.

**No onboarding code, route, database migration or tour component is implemented by this document.** The existing frontend screens remain unchanged.
