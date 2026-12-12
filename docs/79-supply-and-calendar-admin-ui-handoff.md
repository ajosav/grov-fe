# 79 — Hand-off: admin screens for supply and availability, and the crop calendar (6 Dec 2026)

_Owner: Joshua · For: the agent that builds this in `grov-fe` · Status: **Ready to build once the prerequisites in §3 are done.** Written after the backend work in docs 78 and this session. Read §1 and §3 before anything else._

## 1. What you are building

Two pages in the **admin console** (`apps/admin`), under a new "Market" area:

1. **Supply and availability** (`/market/supply`): per commodity, the newest supply class and the evidence behind it. Read-only.
2. **Crop calendar** (`/market/crop-calendar`): ops propose planting, harvest, peak and lean months per commodity and state, and a second person approves them. Only approved rows feed the supply model, so this page is how the model gets its input.

**Why it matters.** Doc 78 §3 says availability and scarcity is its own output next to the price range. It is deterministic and evidence-backed, and it says `INSUFFICIENT_EVIDENCE` when it cannot support a claim. The UI's job is to show that honestly. A page full of "insufficient evidence" is the correct output today, not a bug (doc 78 §4).

**Not in scope** (do not start these): the forecast panel, the Grov Index page, the commodity chart, assistant tools, anything in `apps/app` or `apps/website`, and any change to grov-be or `forecasting/`. If the backend contract is wrong or missing something, stop and report it (§9).

## 2. Read first

- `grov-fe/AGENTS.md`, then the `frontend` skill (`.agents/skills/frontend/SKILL.md`) and only the references it points you to: `routing.md`, `data.md`, `components.md`, `forms.md`, `styling.md`, `accessibility.md`, `testing.md`.
- `../.claude/skills/grov-design/SKILL.md` for anything visual. Its non-negotiables apply.
- Doc 78 §3.3 to §3.5 for the product meaning of classes, the gate and where it shows up.
- Look at `apps/admin/app/pages/audit/audit-logs.tsx` and `apps/admin/app/components/audit/*` as the closest existing admin list page, and `components/catalogue/markup-dialog.tsx` for a dialog form.

## 3. Prerequisites (state of the backend today)

Nothing below is committed or deployed. The work sits uncommitted in `grov-be` (branch `feat/market-data`) and `forecasting/`. **`grov-fe` has no market code at all today**, and `grov-be/openapi/openapi.json` does **not** contain the `/v1/admin/market/*` routes yet (checked: zero matches). So:

1. In `grov-be`: `npm run db:generate`, apply the migration `prisma/migrations/20261206100000_add_supply_assessments`, then `npm run openapi:export`.
2. In `grov-fe`: `yarn generate:api-types` (types land in `libs/models/src/lib/generated/api.ts`; never edit that file). Then `yarn generate:permissions`, which adds `market.calendar.approve` to `permission-keys.generated.ts`. That script reads the live catalogue from a **running grov-be** (`GET /v1/admin/permissions`) and needs `ADMIN_ACCESS_TOKEN`, so start grov-be on the branch with the new permission first (the script's header explains how to get a token). Never hand-type permission strings.
3. If the export does not contain `CropCalendarEntry`, `SupplyAssessment` and the routes in §4, the backend branch is not the one you think it is. Stop and tell Joshua.

Backend source of truth for the contract (read these, do not guess):
`grov-be/src/modules/market-data/schemas/supply.schemas.ts`, `.../schemas/crop-calendar.schemas.ts`, `.../controllers/market-supply.admin.controller.ts`, `.../controllers/crop-calendar.admin.controller.ts`, `.../domain/crop-calendar.ts`.

You will also need `GET /v1/admin/market/commodities` (exists, from the earlier market-data work) to fill the commodity picker. Its schema is `MarketCommodityPage` (`id`, `code`, `name`, ...).

## 4. API contract

All routes are admin-only, web platform, prefix `/v1/admin/market`. Errors use the standard `ApiError` envelope; show copy from `error.code` through `errorMessage()`, never the server `message`.

### 4.1 Supply: `GET /supply?commodityCode=`

Returns `{ items: SupplyAssessment[] }`, **newest assessment per commodity**, ordered by commodity code. No pagination. Permission `market.data.view`.

```json
{
  "items": [
    {
      "commodityCode": "SORGHUM",
      "commodityName": "Sorghum",
      "asOfMonth": "2026-11-01",
      "cropYear": 2026,
      "supplyClass": "HIGH_RISK",
      "reason": "rainfall passed the walk-forward gate",
      "factors": [
        {
          "name": "season_rain_anomaly",
          "value": -0.6,
          "unit": "fraction above or below the climate norm",
          "role": "used",
          "states": ["Kano"],
          "cropYear": 2026,
          "lowCut": null,
          "highCut": null
        },
        {
          "name": "longest_dry_spell_days",
          "value": 12,
          "unit": "days under 1 mm",
          "role": "context",
          "states": [],
          "cropYear": 2026,
          "lowCut": null,
          "highCut": null
        },
        {
          "name": "expected_harvest_price_deviation",
          "value": 0.31,
          "unit": "log vs trailing 12-month mean",
          "role": "used",
          "states": [],
          "cropYear": null,
          "lowCut": -0.15,
          "highCut": 0.15
        }
      ],
      "gate": {
        "live": true,
        "reason": "rainfall beat the baseline in the walk-forward back-test",
        "nTest": 22,
        "wins": 20,
        "cropYears": 26,
        "maeBaseline": 0.141,
        "maeRainfall": 0.013,
        "slope": -0.52
      },
      "calendarConfidence": ["LOW"],
      "states": ["Kano"],
      "priceBasis": "WFP_HDX/NW/RETAIL 2014-01..2023-01",
      "modelVersion": "supply-v1",
      "createdAt": "2026-12-06T10:15:30Z"
    }
  ]
}
```

Facts you can rely on (enforced by the database and the server):

- `supplyClass` is one of `LOW_RISK`, `NORMAL`, `HIGH_RISK`, `INSUFFICIENT_EVIDENCE`.
- A class other than `INSUFFICIENT_EVIDENCE` **always** has a `gate` with `live: true`. The server refuses to return anything else. Still, do not render a risk class if `gate?.live !== true`; render it as insufficient evidence and log nothing.
- When the class is `INSUFFICIENT_EVIDENCE`, `reason` says why (for example "only 3 scored crop years, need 4 after 4 to fit", "calendar has no planting-to-harvest window, so no rainfall feature", "fewer than 24 months of prices", "harvest window already observed for this crop year"). `gate` may be null (no back-test could run) or have `live: false` with `maeBaseline`/`maeRainfall` null.
- `factors[].role` is `used` (moved the class) or `context` (shown only, never moved it). Known `name`s: `season_rain_anomaly`, `longest_dry_spell_days`, `expected_harvest_price_deviation`. Render an unknown name by its raw text rather than dropping it.
- `season_rain_anomaly.value` is a fraction of the climate norm (-0.6 means 60% below normal). `expected_harvest_price_deviation.value` is a natural log ratio against the trailing 12-month mean; for display only, `exp(v) - 1` as a whole percent is acceptable ("about 36% above the recent average"). `lowCut`/`highCut` are the class boundaries on the same scale.
- `asOfMonth` is the first day of the month assessed (`YYYY-MM-DD`). `createdAt` is an instant without milliseconds.

### 4.2 Crop calendar

| Route                                                      | Permission                | Body                      | Notes                                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /crop-calendar?status=&commodityCode=&cursor=&limit=` | `market.data.view`        |                           | Cursor page of `CropCalendarEntry`, newest first. `status` is `PROPOSED`, `APPROVED` or `RETIRED`.                                                                       |
| `POST /crop-calendar`                                      | `market.data.manage`      | `ProposeCropCalendarBody` | Always created `PROPOSED`. 409 `MARKET_CALENDAR_ENTRY_EXISTS` if that commodity and state already has a row (edit it instead). 404 `MARKET_COMMODITY_NOT_FOUND`.         |
| `PATCH /crop-calendar/:id`                                 | `market.data.manage`      | `UpdateCropCalendarBody`  | **Any change sends the row back to `PROPOSED`** and clears `approvedAt`, including edits to approved or retired rows. At least one field required.                       |
| `POST /crop-calendar/:id/approve`                          | `market.calendar.approve` | none                      | 422 if there are no harvest months or the shape is invalid. 409 `MARKET_CALENDAR_ENTRY_RETIRED` for a retired row (edit it first). Approving an approved row is a no-op. |
| `POST /crop-calendar/:id/retire`                           | `market.calendar.approve` | none                      | Stops the model reading it. Retiring a retired row is a no-op.                                                                                                           |

Shapes:

- `CropCalendarEntry`: `id`, `commodity {id, code, name}`, `state`, `plantingMonths[]`, `harvestMonths[]`, `peakHarvestMonths[]`, `leanMonths[]` (all integers 1 to 12, sorted), `confidence` (`LOW|MEDIUM|HIGH`), `sources` and `basis` (nullable text), `status`, `approvedAt` (nullable), `createdAt`, `updatedAt`.
- `ProposeCropCalendarBody` (strict, no extra keys): `commodityId` (uuid), `state` (one of the 36 states or `FCT`, exact spelling in §4.3), the four month arrays (default `[]`), `confidence` (default `LOW`), `sources?`, `basis?` (max 2000 chars each).
- `UpdateCropCalendarBody` (strict): any of the four month arrays, `confidence`, `sources`, `basis` (the last two may be `null` to clear). Commodity and state **cannot** change; to correct them, retire the row and propose a new one.

Validation the server applies, which the form should mirror so people are not surprised (the server stays the authority and returns 422 field errors):

- Peak harvest months must all be harvest months.
- A month cannot be both a planting and a harvest month.
- Planting months must be one continuous run, cyclic over the year (11, 12, 1 is one run; 2 and 9 is not). Same for harvest months.
- Approval additionally needs at least one harvest month.

### 4.3 State names

Exactly these, in this spelling (they match the names the weather points use, so a typo would leave a crop with no rainfall). Only seven states have a weather point today: Bauchi, Borno, Kano, Katsina, Oyo, Sokoto and Yobe. A row for any other state is accepted, but contributes no rainfall until a point is added in `forecasting/src/fetchers/power.py`. Consider noting this next to the state picker. The full list: Abia, Adamawa, Akwa Ibom, Anambra, Bauchi, Bayelsa, Benue, Borno, Cross River, Delta, Ebonyi, Edo, Ekiti, Enugu, FCT, Gombe, Imo, Jigawa, Kaduna, Kano, Katsina, Kebbi, Kogi, Kwara, Lagos, Nasarawa, Niger, Ogun, Ondo, Osun, Oyo, Plateau, Rivers, Sokoto, Taraba, Yobe, Zamfara. Use the generated enum type from `@grov/models` for the select options rather than retyping the list. If it is not exposed as an enum, ask for it (§9) rather than hard-coding it.

### 4.4 New error codes needing copy

`MARKET_CALENDAR_ENTRY_NOT_FOUND`, `MARKET_CALENDAR_ENTRY_EXISTS`, `MARKET_CALENDAR_ENTRY_RETIRED`. Add copy for them in `libs/shared/src/lib/errors/error-message.ts`, following its existing pattern. No market error codes have copy there yet, so also add `MARKET_COMMODITY_NOT_FOUND` (which the propose route can return) and check how unknown codes fall back.

## 5. Page 1: Supply and availability

- **Route and nav.** `/market/supply`, title `Supply and availability · ${appConfig.brandName} admin`. Add a "Market" nav group with this page (and the calendar page) only when the pages exist. Gate with `<RequirePermission>` using `PERMISSIONS` for `market.data.view`.
- **List.** One row per item: commodity name, class chip, one-line reason, crop year, "as of" month. Sort as the server does (commodity). Loading is a skeleton, error is an `Alert`, empty is an `EmptyState`.
- **Empty state copy** explains what is missing, not "no data": the model needs approved crop calendar rows and stored rainfall before it can assess anything. Link to the calendar page.
- **Class chip.** Four tones from design tokens only. Colour must never be the only signal: always show the label text (and an icon). `INSUFFICIENT_EVIDENCE` is a **neutral** tone, not an error or warning, and its label should read like "Not enough evidence yet". `HIGH_RISK` means more risk of scarcity or a dear harvest (price pressure up), `LOW_RISK` the opposite, `NORMAL` neither. Say what the chip means in a tooltip or legend, not by colour.
- **Detail** (side panel or dialog, your call per `components.md`):
  - Evidence: each factor with a plain-language label and value, marked "Used" or "Context only". Context-only factors must say they did not affect the class.
  - The test behind it: when `gate` exists, show crop years scored, years rainfall won, and the two error figures side by side (baseline vs rainfall) with the slope direction in words ("less rain, higher harvest prices"). When `gate.live` is false, show the gate's `reason` as why rainfall was not used.
  - Data basis: `priceBasis`, `states`, `calendarConfidence` (with a note when it is `LOW`: "Based on a starter calendar not yet reviewed in the field"), `modelVersion`.
- **Do not**: compute or invent a class, probability or forecast on the client; show any number the API did not send beyond the display conversions in §4.1; promise accuracy (doc 78 §4: no claims beyond the back-test).

## 6. Page 2: Crop calendar

- **Route and nav.** `/market/crop-calendar`, gated on `market.data.view`. Status filter as tabs or a segmented control, **kept in the URL** (`?status=PROPOSED`), default `PROPOSED` so reviewers land on what needs a decision. Cursor pagination per `data.md`.
- **Row.** Commodity, state, a 12-month strip (J to D) showing planting, harvest, peak harvest and lean months with distinct, accessible marks (not colour alone, and a text alternative such as "Harvest: November, December"), confidence, status badge, last updated. Build the strip as one component, in `@grov/ui` or the admin app per `components.md`, and unit-test its month-to-cell logic including a run that wraps the year.
- **Propose** (button gated on `market.data.manage`): dialog form with the commodity picker (from `GET /admin/market/commodities`), state select, four month pickers, confidence, sources, basis. Use the forms reference for validation, field errors (`error.fieldError('field')`) and server errors. Mirror the shape rules from §4.2 inline. On `MARKET_CALENDAR_ENTRY_EXISTS`, offer to open that existing row for editing rather than only showing an error (find it via the list filtered by commodity).
- **Edit** (gated on `market.data.manage`): same form, commodity and state read-only. **If the row is `APPROVED` or `RETIRED`, say before saving that it will return to Proposed and need approval again.** After saving, show the new status.
- **Approve and Retire** (gated on `market.calendar.approve`, a different permission from editing; hide or disable with a reason, per `auth.md`). Approve is available only on `PROPOSED` rows. If the row has no harvest months, disable it with the reason instead of letting the server 422. Retire asks for confirmation and says the model will stop reading the row.
- **Make "what this does" obvious.** A short line at the top of the page: only approved rows feed the supply model; editing returns a row to proposed.
- **Starter data.** There are 16 low-confidence rows in `forecasting/research/crop-calendar-2026-12-05/starter.csv`. Do **not** build an importer and do not seed them from the UI. Ops enter them through the Propose form (or a later task loads them), and someone reviews each before approving.
- **Commodity codes matter.** The supply model joins calendar rows to price series by commodity code, so the row must use a real code from the commodity list. The starter file uses crop names that do not all exist as codes. Seeded codes are `SORGHUM`, `MILLET`, `YAM`, `COWPEA`, `MAIZE_WHITE`, `MAIZE_YELLOW`, `GARI_WHITE`, `GARI_YELLOW` (there is no plain `MAIZE` or `GARI`). So "maize" needs one row per colour, and "cowpeas" is `COWPEA`. Show the code beside the name in the picker so ops pick deliberately, and do not invent a mapping in the UI.

## 7. Wiring

- Use `yarn gen:resource` for the data layer, never hand-rolled wiring. **Check its output**: it builds `/v1/admin/<name>`, but these routes are `/v1/admin/market/crop-calendar` and `/v1/admin/market/supply`. Fix the generated URLs and the query keys, and delete what you do not need (supply has only a list, no mutations).
  - `yarn gen:resource market-crop-calendar --entity CropCalendarEntry --admin`
  - `yarn gen:resource market-supply --entity SupplyAssessment --admin`
- Server state through `@grov/hooks` only; HTTP only in `@grov/api`; types only from `@grov/models`. After a calendar mutation, invalidate the calendar list **and** the supply list (an approved row changes what the model can read, though the supply page itself only updates on the next model run, so say that in the UI rather than implying instant change).
- Copy and labels: put the factor-name-to-label map and the class labels in one place, not scattered through components.

## 8. Tests and "done"

- Unit tests (Vitest, per `testing.md`): the month strip (wrap-around run, empty arrays, overlapping phases), the factor display conversions, the class-to-label/tone mapping including the "no live gate means insufficient" guard, and the propose form's shape rules.
- Hook/component tests for the loading, empty and error states and the permission gating of each action.
- **Done means** `yarn verify` passes (or `yarn check:arch && yarn nx affected -t lint typecheck test build` for the projects you touched). Run it and report the output. For UI, say what you checked: light and dark, 360px and desktop, keyboard only, screen-reader names on the chips and the month strip.
- Commits: `type(scope): subject`, scope = project (for example `feat(admin): crop calendar review page`). Do not commit generated files you were told not to edit by hand; regenerated generated files are expected to change.

## 9. If something does not fit

Do not edit generated files, `eslint.config.mjs`, `tools/scripts/check-architecture.ts`, tsconfig or CI to get green, and do not touch grov-be. Report back, with the exact missing field or route, if any of these happen:

- the OpenAPI export lacks the §4 routes or schemas;
- a field in the real response differs from §4;
- the state list is not available as a generated enum;
- `market.calendar.approve` is missing after `yarn generate:permissions`.

## 10. Known limits to keep in mind (and not paper over in the UI)

- **Almost everything will read "Not enough evidence yet" at first.** The gate needs at least 8 crop years of prices and rainfall in one producing-region market, and today only some WFP series reach that. That is the intended outcome (doc 78 §4).
- **Rainfall values are revised after the fact**, so back-tests use final values. Do not describe the test as proof of real-time accuracy.
- **Crop calendar rows are starter data**, all `LOW` confidence, with some phases left blank on purpose. Cowpeas, yam and gari have no planting months in the starter, so they cannot get a rainfall feature and will read "no planting-to-harvest window" until ops add planting months.
- **Assessments update only when the model runs** (`python -m pipelines.run supply`); there is no scheduled run yet, so "as of" may be old. Always show the as-of month.

## 11. Follow-ups after this lands (not for you now)

Forecast panel and Grov Index page (endpoints `GET /admin/market/forecasts` and `/admin/market/freshness` already exist), the commodity chart, assistant `market` tools, scheduling the weather and supply tasks, and a customer-facing availability signal (needs product copy and the back-test numbers first).
