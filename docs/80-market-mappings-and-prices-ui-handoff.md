# 80 — Hand-off: admin screens for source mappings and market prices (6 Dec 2026)

_Owner: Joshua · For: the agent that builds this in `grov-fe` · Status: **Ready to build.** Builds on doc 79 (supply and crop calendar pages, already in `apps/admin`). Read §1 and §3 first._

## 1. What you are building

Two more pages in the **admin console** (`apps/admin`), in the same "Market" area as `/market/supply` and `/market/crop-calendar`:

1. **Source mappings** (`/market/mappings`): ops review how names in WFP, NBS and the Lagos tracker map to Grov commodities. **Nothing lands in the price tables until a mapping is confirmed**, so this page is what turns ingested data into prices. It is the more urgent of the two.
2. **Prices and forecasts** (`/market/prices`): data freshness per source, the newest price per commodity, and the forecast price range with its back-test accuracy. Read-only. This is what stakeholders will look at.

**Not in scope:** the Grov Index chart, signals and alerts, assistant tools, anything in `apps/app` or `apps/website`, and any change to `grov-be` or `forecasting/`. If the backend contract is wrong or missing something, stop and report it (§9).

## 2. Read first

- `grov-fe/AGENTS.md`, then the `frontend` skill (`.agents/skills/frontend/SKILL.md`) and only the references it points you to.
- `../.claude/skills/grov-design/SKILL.md` for anything visual.
- Doc 79 and the code it produced: `apps/admin/app/pages/market/supply.tsx` and `crop-calendar.tsx`, `components/market/*`, `libs/api/src/lib/endpoints/admin-market-*.ts`, `libs/hooks/src/lib/api/admin-market-*.ts`, `libs/api/src/lib/query-keys.ts`. Copy their pattern for endpoints, hooks, query keys, tests and page structure. Do not invent a second one.

## 3. State of the backend today

- The routes below exist in `grov-be` (`controllers/market-data.admin.controller.ts` and `market-forecasts.admin.controller.ts`). The API types are already generated in `libs/models/src/lib/generated/market.ts`, which `schemas.ts` re-exports from. The generated file already has `MarketMapping`, `UpdateMarketMappingBody`, `MarketForecastSeries` and `MarketFreshness`, but `libs/models/src/lib/schemas.ts` does not export them yet: add those four exports there, next to `SupplyAssessment`. If a type is missing or stale, run `yarn generate:market-types` (see `tools/scripts/generate-market-types.mjs`) rather than editing the generated file.
- Permissions already exist in `permission-keys.generated.ts`: `PERMISSIONS.MARKET.DATA_VIEW` (see everything) and `PERMISSIONS.MARKET.DATA_MANAGE` (confirm or ignore a mapping). Gate the pages with VIEW and the actions with MANAGE, as the crop calendar page does.
- Existing hook you can reuse: `useMarketCommodities` (`admin-market-commodities.ts`), an infinite query over pages (`page.meta.nextCursor`), so flatten its pages. There are **no** hooks yet for mappings, forecasts or freshness. You add them.

## 4. API contract

All under `/v1/admin/market`. Responses use the usual envelope; lists are cursor-paged (`cursor` query, `nextCursor` in the envelope). Use `client.requestEnvelope` for paged lists, as the commodities endpoint does.

| Method and path                                            | Permission | Notes                                                                                          |
| ---------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| `GET /mappings?status=&cursor=`                            | VIEW       | `status` is `PROPOSED`, `CONFIRMED` or `IGNORED`; newest first                                 |
| `PATCH /mappings/:id`                                      | MANAGE     | body `{status: 'CONFIRMED'\|'IGNORED', commodityId?, kgPerUnit?}`; returns the updated mapping |
| `GET /commodities?status=&cursor=`                         | VIEW       | commodity plus `latest[]`: newest month per region and level                                   |
| `GET /forecasts?commodityCode=&regionCode=&level=&cursor=` | VIEW       | one series per commodity, region, source and level, each with `horizons[]`                     |
| `GET /freshness`                                           | VIEW       | per source: last run, last loaded run, newest price month, and the newest forecast run         |

**Mapping row** (`MarketMapping`): `id`, `sourceCode` (`WFP_HDX`, `NBS_FPW`, `LASG_TRACKER`), `externalCommodity`, `externalUnit`, `priceType` (`RETAIL`, `WHOLESALE`, `FARMGATE`), `status`, `baseQtyPerUnit` (grams, or millilitres, in one external unit; null until known), `kgPerUnit` (same size as a string like `"2.600"`), `commodity` (`{id, code, name}` or null), `createdAt`, `updatedAt`.

**Confirm rules** (enforced by the server): CONFIRMED needs a commodity and a unit size, sent now or already on the mapping. `kgPerUnit` is a decimal string, at most 6 digits and 3 decimals (`"50"`, `"2.6"`, `"0.5"`). IGNORED clears the commodity. A confirmation takes effect on the **next import**, so the page must say so: _"Applies the next time this source is imported."_ Do not imply the prices appear instantly.

**Forecast series** (`MarketForecastSeries`): `commodityCode`, `commodityName`, `displayUnit`, `regionCode`, `sourceCode`, `level`, `generatedForMonth` (the last observed month, `YYYY-MM-DD`), `horizons[]`. Each horizon: `horizonMonths` (1 or 3 today), `targetMonth`, `p10KoboPerKg`, `p50KoboPerKg`, `p90KoboPerKg`, `rangeWidthBps`, `model`, `modelVersion`, `showDirection`, and `accuracy` (`mapeBps`, `coverageBps`, `directionHitBps`, `baseUpBps`, `n`, `windowFrom`, `windowTo`) or null. Money is **kobo per kg** (per litre for liquids): divide by 100 for naira.

**Freshness** (`MarketFreshness`): `sources[]` with `sourceCode`, `sourceName`, `lastRunStatus` (`RUNNING`, `SUCCEEDED`, `FAILED`, `PARTIAL`, `SKIPPED`, or null), `lastRunAt`, `rowsRead`, `rowsWritten`, `rowsUnmapped`, `lastLoadedAt`, `newestPriceMonth`, `lastError`; plus `lastForecastRunStatus`, `lastForecastRunAt`, `lastForecastSuccessAt`.

## 5. Page 1: Source mappings (`/market/mappings`)

**Job:** let ops clear a long list of proposed mappings quickly and correctly. Expect hundreds of rows; speed matters more than decoration.

- **Filter:** status tabs, defaulting to **Proposed**, with Confirmed and Ignored. A source filter (WFP, NBS, Lagos tracker) and a text search on the external name (client side over the loaded pages is fine; load all pages for the current status).
- **Row:** source, external name, external unit, price type. In Proposed rows: a **commodity select** (searchable, from `useMarketCommodities`, showing name and code), a **kg per unit** field, and **Confirm** and **Ignore** buttons. In Confirmed rows show the commodity and unit size, with an **Edit** action that reopens the same controls.
- **Confirm** is disabled until a commodity is chosen and `kgPerUnit` is a valid decimal. Send `{status: 'CONFIRMED', commodityId, kgPerUnit}`. On success the row leaves the Proposed list without a full reload (update the query cache), and a small toast says "Confirmed. Applies the next time this source is imported."
- **Ignore** asks nothing more for a Proposed row. Send `{status: 'IGNORED'}`.
- **Speed features that matter:** keyboard flow (Tab from commodity to unit to Confirm, Enter to confirm), and after a confirm the focus moves to the next row. A **"Same as above"** shortcut that copies the previous row's commodity and unit size is welcome, because NBS and WFP repeat items across zones and levels.
- **Show the unit text prominently.** Units like `50 KG`, `100 Tubers`, `1 litre`, `3.3kg (1 Paint)` are the part ops must read to set `kgPerUnit` correctly. Do not truncate it.
- **Empty state (Proposed):** "No mappings waiting. New names from the next import appear here."
- **Permissions:** without MANAGE, the controls are hidden and the page is read-only.

**Copy:** plain and direct. A mapping decides which commodity a price belongs to; a wrong unit size silently makes every price for that name wrong by that factor. Put one line of help above the list saying so: _"The unit size is how many kg (or litres) one external unit is. 50 KG is 50. 3.3kg (1 Paint) is 3.3."_ Do not add more help text than that.

## 6. Page 2: Prices and forecasts (`/market/prices`)

**Job:** show stakeholders what data Grov holds, how fresh it is, and what the forecast range looks like, without overstating it.

**A. Freshness strip (top).** One chip per source from `/freshness`: name, last loaded date, newest price month, and run status. If `rowsUnmapped > 0`, show "N rows waiting on mappings" as a link to `/market/mappings`. If `lastRunStatus` is `FAILED`, show it in the error style with `lastError` in a disclosure (admins only). Also show the forecast run: last success time.

**B. Commodity table.** From `/commodities`: name, category, and the newest price per region and level (`latest[]`): price in ₦ per kg, the month it is for, and the number of observations. A commodity with no `latest` shows "No prices yet." Sort by name; search by name.

**C. Forecast panel** (opens when a commodity is selected, or as an expandable row). From `/forecasts?commodityCode=`. For each series (region, level, source) show each horizon as a **range, not a point**:

- A horizontal range bar from p10 to p90 with the p50 marked, labelled in ₦ per kg (`displayUnit`), and the target month ("March 2027").
- Under it, the accuracy line when `accuracy` is present: "Back-tested on {n} months: typical error {mapeBps/100}%. {coverage}% of actuals fell inside this range." If `accuracy` is null, say "No back-test yet" and do not hide the range.
- **Direction:** show a rising or falling arrow **only** when `showDirection` is true. Never infer a direction from p50 against the last price yourself.
- **Wide range:** if `rangeWidthBps` is large (over 4000, i.e. 40% of the median) add the note "Wide range, low confidence."
- A series' `generatedForMonth` is the last observed month. Show it: "Based on prices to {month}."
- **Empty state:** "No forecast for this commodity yet. A series is only forecast when its latest data is current and it has enough history." This is the common case today (the Lagos tracker has no 2026 months yet), so it must look intentional, not broken.

**Do not** draw a line chart of history, a trend arrow, a "next month will be ₦X" sentence, or any wording that implies certainty. Doc 70 and 78 are explicit: the range is the product, and claims stay inside the back-test.

## 7. Wiring

1. Endpoints: `libs/api/src/lib/endpoints/admin-market-mappings.ts`, `admin-market-forecasts.ts` (forecasts and freshness), registered in `endpoints/index.ts` and `api-provider.tsx` like `adminMarketSupply`. Types come from `@grov/models`, using the names in `generated/market.ts`: `MarketMapping`, `UpdateMarketMappingBody`, `MarketForecastSeries`, `MarketFreshness` (exports added in §3).
2. Query keys in `query-keys.ts`: `adminMarketMappings`, `adminMarketForecasts`, `adminMarketFreshness`, following the existing pattern. A mapping update invalidates `adminMarketMappings` and `adminMarketCommodities`.
3. Hooks in `libs/hooks/src/lib/api/`, exported from `libs/hooks/src/index.ts`: `useMarketMappings(status)`, `useUpdateMarketMapping()`, `useMarketForecasts(commodityCode)`, `useMarketFreshness()`.
4. Routes and nav: `route('market/mappings', pg('market/mappings'))` and `route('market/prices', pg('market/prices'))` in `routes.ts`, `paths` entries, and nav items beside Supply and Crop calendar. Keep the existing `market-intelligence` page as is; do not repurpose it.
5. Page `handle`: `{requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]}}`; write controls check `DATA_MANAGE`.

## 8. Tests and done criteria

Follow `market-pages.test.tsx` and `market-display.test.tsx`. Cover at least:

- Mappings: Proposed list renders; Confirm is disabled until commodity and unit size are valid; confirming calls PATCH with the right body and removes the row; Ignore sends `{status: 'IGNORED'}`; a viewer without MANAGE sees no controls.
- Prices: freshness strip shows the unmapped link when `rowsUnmapped > 0`; the range bar shows p10 and p90 in naira; direction appears only when `showDirection` is true; no-forecast and no-prices empty states; `accuracy: null` still shows the range.
- Run lint, typecheck, unit tests and the repo's accessibility checks for the touched files. Done when the pages work against a running grov-be with the seed data and the checks pass. State plainly in the PR what you did not run.

## 9. When to stop and report

- A route in §4 is missing from the running backend, or a response differs from §4.
- Types in `generated/market.ts` are stale or missing (`yarn generate:market-types` fails).
- You need a change in `grov-be` or `forecasting/`.
- The grov-design rules conflict with something in §5 or §6.

Report what you found and what you assumed. Do not work around a backend gap in the UI.
