# BroilerOS Farm and House Setup Specification

**Status:** Product decisions approved for first-release design; implementation not started  
**Branch:** `gpt-branch`  
**Related:** [Farmer Onboarding and Guided Product Tour](./ONBOARDING_AND_PRODUCT_TOUR.md), [Database Workflow](./DATABASE_WORKFLOW.md), [Frontend API Contract](./FRONTEND_API_CONTRACT.md)

## 1. Purpose and scope

Define the minimum information required to create a farm and add its houses. This is the source of truth for the first-release farm setup workflow.

The farmer account may own multiple farms. Each farm has one owner in the first release; shared membership is deferred. A farm may exist with zero houses. Farm creation must not require a batch, birds, production targets, photos or financial information.

## 2. Farm creation fields

| Field | Requirement | Validation / behavior |
|---|---|---|
| Farm name | Required | Trim whitespace; 2–80 characters. Names do not need to be unique across an owner's farms; the farm ID is the identity. |
| District / city | Required | Select from the maintained Uganda administrative-unit dataset; store the stable administrative code/ID, not only a display string. |
| Sub-county / division / town council | Optional | Filtered by selected district/city; store stable code/ID. |
| Parish / ward | Optional | Filtered by selected sub-county/division/town council; store stable code/ID. |
| Village / cell | Optional | Filtered by selected parish/ward; store stable code/ID. |
| Farm description | Optional | Plain text, maximum 500 characters; no rich text or HTML. |

The form should present the location hierarchy progressively: District/City first, then optional lower-level selectors. Do not require the farmer to know or enter a region. Region and sub-region are derived from the selected administrative unit and retained as reference/display data where useful.

### Administrative data source

Use Uganda Bureau of Statistics (UBOS) administrative-unit identifiers and hierarchy as the authoritative baseline. Maintain a versioned local copy in the application/database rather than calling an external dataset service for every form interaction. Record source/version and refresh date when importing updates. Review newly created, renamed, split, merged or retired units before publishing a refreshed dataset.

References:
- [UBOS official statistics](https://www.ubos.org/)
- [UBOS 2024 Census area-profile release](https://www.ubos.org/wp-content/uploads/2025/06/Press-Release-Census-2024-Area-Profiles-June-2025.pdf)
- [Uganda administrative-unit dataset and UBOS code hierarchy](https://opendata.ssmusoke.dev/public/datasets/administrative-units) — useful machine-readable distribution/crosswalk; verify its source date and codes against UBOS before import.

If an exact village or parish is missing, the farmer can still create the farm with the required district/city and leave lower-level fields blank. Do not invent an administrative unit or make free text masquerade as a verified administrative ID. A separate optional directions/landmark field can be considered later if field research demonstrates a need; it is not part of the first form.

### Deliberately excluded from farm creation

- Region as a separately entered field (derived from administrative data).
- Farm phone number or public contact number. The account phone remains an account-profile field; public sharing requires a separate explicit preference/consent.
- GPS coordinates, map pin or exact street address.
- Farm size/acreage, bird capacity, number of houses or house details.
- Breed/strain, supplier, chick count, placement date, vaccination plan or target sale date.
- Farm photographs, marketplace listing or financial opening balance.

These can be considered as later farm-profile enhancements, not onboarding blockers.

## 3. Farm creation workflow

1. The verified farmer opens **Create farm**.
2. The form asks for farm name and district/city; lower administrative levels and description are optional.
3. The client validates for usability, but the server repeats all validation and resolves administrative IDs against the maintained dataset.
4. The server derives owner identity from the authenticated session. The request must not contain an accepted `ownerUserId`.
5. The server creates the farm in one database transaction, with a server-generated ID and timestamps.
6. On success, the farm appears in the owner's farm list and becomes the active farm for the current workspace.
7. The client loads that farm's workspace. If the response fails after creation, retry the read using the returned farm ID; do not repeat the create request.
8. The farmer may choose **Add a house** or **Do this later** and can enter the workspace with zero houses.

Farm creation and first-house creation are separate transactions. Do not make farm creation depend on house creation, and do not silently create a default house.

## 4. House creation fields

| Field | Requirement | Validation / behavior |
|---|---|---|
| House name | Required | Trim whitespace; 1–40 characters; unique within the farm without case sensitivity after trimming. |
| Planned bird capacity | Optional | If supplied, a positive whole number. Label it as an estimate/planned capacity, not a guaranteed safe stocking recommendation. |

No house count, house type, dimensions, ventilation specification, equipment inventory, GPS location or notes field is required in the first-release create form. A house belongs to the active farm selected in the authenticated workspace; server ownership validation remains mandatory.

A farmer may add houses one at a time. After saving, show the created house and offer **Add another house** or **Finish**. Do not ask for a total house count in advance and do not create blank placeholder rows.

### Capacity behavior

Capacity is descriptive planning information in this release. If a batch placement later exceeds the saved planned capacity, the interface may show a clear warning for the farmer to review, but must not silently change the entered value or enforce an unvalidated stocking-density rule. Any hard limit requires separate poultry-domain validation and approval.

### House status and batch relationship

Do not let the farmer manually set a house to “occupied” or “available” during house creation. Availability/occupancy is derived from the persisted batch relationship and lifecycle. The existing demo adapter prevents a second active batch in a house; confirm that domain rule and its concurrency behavior in the batch-lifecycle specification before production enforcement. A batch must reference a real house belonging to the same farm. Do not create a placeholder house to bypass that requirement.

## 5. Empty states and checklist behavior

- A farm with zero houses is valid, not an error.
- The farm screen explains that houses represent poultry housing locations and offers **Add your first house**.
- The farmer can dismiss this prompt and continue using other available farm features.
- The setup checklist marks house setup as **Not started**, **In progress**, **Completed** or **Not now** based on actual persisted state.
- Creating one house completes the basic “Add houses” checklist item; the farmer can add more later.
- Batch creation remains unavailable until at least one valid house exists. Explain why and provide a direct route to add a house.
- Do not create a fictitious batch or sample production record to populate the dashboard.

## 6. API and provider contract implications

Proposed endpoints (design only; not implemented):

- `GET /api/v1/administrative-units/districts`
- `GET /api/v1/administrative-units/children?parentId=...`
- `GET /api/v1/farms`
- `POST /api/v1/farms`
- `GET /api/v1/farms/:farmId/houses`
- `POST /api/v1/farms/:farmId/houses`
- `GET /api/v1/farmer/workspace?farmId=...`

The provider contract will need explicit `createFarm`, `listFarms`, `selectFarm`/selected-farm context and `createHouse` operations, or equivalent typed operations. Farm and house IDs from the client are selectors only. The server checks owner and parent-child scope on every operation. Administrative-unit endpoints can be public/read-only, but the server validates submitted codes on writes.

Farm creation and house creation each need an idempotency strategy for safe retries. The UI must distinguish a failed create from a successful create followed by a failed workspace refresh.

## 7. Database and security requirements

- `farms.owner_user_id` is set from the verified server identity.
- Farm location references stable administrative-unit codes/IDs; preserve a historical display snapshot or a deliberate reference policy when official names change.
- `houses.farm_id` is non-null and references the owning farm.
- House name uniqueness is enforced per farm using a normalized/case-folded value or equivalent database constraint.
- Optional planned capacity is null or a positive integer.
- Farm and house child relationships use constraints that prevent cross-farm references.
- RLS and service authorization permit only the owner to access farm and house rows.
- No cascade deletion of operational history is introduced by this specification.
- All writes are validated in the service and constrained in PostgreSQL; frontend validation is not a security boundary.

## 8. Acceptance tests before onboarding release

1. Verified farmer creates a farm with required fields and no houses.
2. Farmer creates a farm with optional lower-level location fields omitted.
3. Invalid or retired administrative IDs are rejected.
4. Region/sub-region display is derived consistently from the selected administrative unit.
5. Owner identity cannot be overridden by request payload.
6. Farm create retry cannot create duplicate farms after a response/refresh failure.
7. Farmer can create a house later from the farm screen.
8. Duplicate house names within one farm are rejected regardless of case/outer whitespace.
9. The same house name is allowed in a different farm owned by the same user.
10. Missing capacity is accepted; zero, negative, fractional or non-numeric capacity is rejected.
11. House creation failure leaves the farm and existing houses intact.
12. A farmer cannot create/read a house under another user's farm.
13. Batch creation without a house is blocked with a helpful explanation; cross-farm house IDs are rejected.
14. A zero-house farm has a usable empty state and can navigate the rest of the workspace.

## 9. Farm lifecycle and ownership decisions

### Farm archive and restoration

- Farms are archived, not hard-deleted, in the first release. Operational, financial, marketplace and audit history is retained.
- Only the owner may archive or restore their farm.
- A farm cannot be archived while it has an active batch. The farmer must complete the batch through the normal batch workflow first.
- On archive, active marketplace listings owned by the farm are paused; existing enquiries and history remain readable to the owner.
- An archived farm is excluded from the normal active-farm selector and cannot receive new operational records, expenses, sales, houses, batches or listings.
- The owner can view archived farm history in an Archived farms area and restore the farm.
- Restoring a farm does not automatically republish its listings; the owner must explicitly reactivate each listing.
- No permanent-delete control is offered in the farmer UI. Any legally required account/data erasure is handled through a separately designed privacy process, with lawful retention obligations assessed.

### Ownership transfer and sharing

- Farm ownership transfer is not supported in the first release, including manual in-app transfer.
- One farm has one owner. Staff, family, manager invitations and shared membership are deferred.
- Support/admin access is not a substitute for ownership and must follow the separately approved audited support-access policy.

### Active farm selection

- The active farm selection is remembered per browser/device using a device-local preference.
- The saved farm ID is only a convenience selector; every API request revalidates that the authenticated user owns the farm and that it is not archived.
- On a device with one active farm, select it automatically. With multiple farms, remember that device's last valid selection. If there is no valid saved selection (new device, cleared storage, deleted/archived farm), show the farm picker rather than silently selecting the first farm.
- Farm selection is independent across devices. Changing the active farm on one device does not change another device's selection.
- Logout clears the local active-farm preference. It must not affect the server-side farm or other devices.

## 10. House lifecycle decisions

- A house can be renamed and its optional planned capacity can be changed by its farm owner.
- House name remains unique within the farm after trimming and case normalization.
- Capacity may be cleared (null) or set to a positive whole number. Changing capacity affects the current planning display only; it does not rewrite historical batch placement data.
- Houses are archived, not hard-deleted, once created. Archive is blocked while the house has an active batch.
- An archived house is unavailable for new batches and new operational activity, but its historical batches and records remain visible.
- A house can be restored by its farm owner. Restoration is blocked if the house has an active batch (which should not normally occur because archive is blocked while active).
- House merging and permanent deletion are not supported in the first release. A mistakenly created empty house can be archived.
- House occupancy is derived from its active batch relationship; farmers do not manually toggle occupied/available.

## 11. Batch-to-house occupancy rule

- A house may have at most one active batch at a time.
- A batch must reference a real, non-archived house in the same farm.
- A second active batch cannot be created until the previous batch is explicitly marked completed.
- Completion is an explicit farmer action with a confirmation step; target-sale date passing does not automatically complete a batch.
- A completed batch retains its records and history and cannot be silently reopened. Any correction/reversal workflow requires a separately designed audited operation.
- Enforce the one-active-batch rule in PostgreSQL with a partial unique index (or an equivalent concurrency-safe constraint) on active batches per house, in addition to service validation. This closes the race where two simultaneous requests might both pass an application-only check.
- A house becomes available for a new batch only after the previous batch is completed. No capacity-based hard block is added until stocking rules are validated by poultry-domain experts.

## 12. First-batch onboarding decision

First-batch setup is optional and is offered from the post-creation checklist/dashboard, not as a mandatory registration/farm-creation step. It is shown only when the farm has at least one eligible house. If no house exists, the app offers Add a house and explains the dependency.

## 13. Remaining separate decisions

The following are intentionally outside this first-release setup contract: an account-wide multi-farm dashboard; any ownership-transfer or shared-membership feature; permanent deletion and legal retention workflows; house merging; and any future poultry capacity/stocking-density enforcement.
