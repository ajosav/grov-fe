import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {Api} from '@grov/api';
import type {MarketForecastSeries, MarketFreshness} from '@grov/models';
import {renderRoutes} from '@grov/test-utils';

import Prices from './prices';

const freshness: MarketFreshness = {
  sources: [
    {
      sourceCode: 'NBS_FPW',
      sourceName: 'NBS food prices',
      lastRunStatus: 'SUCCEEDED',
      lastRunAt: '2026-12-05T10:00:00.000Z',
      rowsRead: 100,
      rowsWritten: 88,
      rowsUnmapped: 12,
      lastLoadedAt: '2026-12-05T10:00:00.000Z',
      newestPriceMonth: '2026-10-01',
      lastError: null,
    },
    {
      sourceCode: 'LASG_TRACKER',
      sourceName: 'Lagos tracker',
      lastRunStatus: 'FAILED',
      lastRunAt: '2026-12-05T10:00:00.000Z',
      rowsRead: null,
      rowsWritten: null,
      rowsUnmapped: 0,
      lastLoadedAt: null,
      newestPriceMonth: null,
      lastError: 'Source file moved',
    },
  ],
  lastForecastRunStatus: 'SUCCEEDED',
  lastForecastRunAt: '2026-12-05T10:00:00.000Z',
  lastForecastSuccessAt: '2026-12-05T10:00:00.000Z',
};

const base = {
  category: 'Grains',
  displayUnit: 'kg',
  storable: true,
  shelfLifeDays: null,
  status: 'ACTIVE',
};
const rice = {
  ...base,
  id: 'c1',
  code: 'RICE_LOCAL',
  name: 'Local rice',
  latest: [
    {
      regionCode: 'LAGOS',
      level: 'RETAIL',
      month: '2026-10-01',
      priceKoboPerKg: 185000,
      observations: 14,
    },
  ],
};
const yam = {...base, id: 'c2', code: 'YAM', name: 'Yam', latest: []};

function series(overrides: Partial<MarketForecastSeries['horizons'][number]> = {}) {
  return {
    commodityCode: 'RICE_LOCAL',
    commodityName: 'Local rice',
    displayUnit: 'kg',
    regionCode: 'LAGOS',
    sourceCode: 'NBS_FPW',
    level: 'RETAIL',
    generatedForMonth: '2026-10-01',
    horizons: [
      {
        horizonMonths: 3,
        targetMonth: '2027-01-01',
        p10KoboPerKg: 120000,
        p50KoboPerKg: 150000,
        p90KoboPerKg: 180000,
        rangeWidthBps: 2000,
        model: 'seasonal-v2',
        modelVersion: '1',
        showDirection: false,
        accuracy: {
          mapeBps: 1200,
          coverageBps: 7800,
          directionHitBps: null,
          baseUpBps: 5000,
          n: 24,
          windowFrom: '2024-01-01',
          windowTo: '2025-12-01',
        },
        ...overrides,
      },
    ],
  } as MarketForecastSeries;
}

function renderPrices(forecasts: MarketForecastSeries[], commodities = [rice, yam]) {
  const api = {
    adminMarketCommodities: {list: vi.fn(async () => ({data: commodities, meta: {}}))},
    adminMarketForecasts: {
      freshness: vi.fn(async () => freshness),
      list: vi.fn(async () => ({data: forecasts, meta: {nextCursor: null}})),
    },
  } as unknown as Partial<Api>;
  renderRoutes([{path: '/', Component: Prices}], {api});
}

async function openForecast(name: string) {
  await userEvent.click(await screen.findByRole('button', {name: `Show forecast for ${name}`}));
}

it('links rows waiting on mappings to the mappings page and shows a failed run with its error', async () => {
  renderPrices([]);
  expect(await screen.findByRole('link', {name: '12 rows waiting on mappings'})).toHaveAttribute(
    'href',
    '/market/mappings'
  );
  expect(screen.getByText('Source file moved')).toBeInTheDocument();
  expect(screen.getByText('Last success 5 Dec 2026')).toBeInTheDocument();
});

it('shows the newest price in naira per kg and says when there are none', async () => {
  renderPrices([]);
  expect(await screen.findByText('₦1,850')).toBeInTheDocument();
  expect(screen.getByText(/October 2026 · 14 observations/)).toBeInTheDocument();
  expect(screen.getByText('No prices yet.')).toBeInTheDocument();
});

it('shows each horizon as a range with its back-test, and no direction unless the API asks for it', async () => {
  renderPrices([series()]);
  await openForecast('Local rice');
  expect(await screen.findByText('January 2027')).toBeInTheDocument();
  expect(screen.getByRole('img', {name: /₦1,200 to ₦1,800 per kg, middle ₦1,500/})).toBeVisible();
  expect(screen.getByText('₦1,200')).toBeVisible();
  expect(screen.getByText('₦1,800')).toBeVisible();
  expect(screen.getByText('Based on prices to October 2026.')).toBeInTheDocument();
  expect(
    screen.getByText(
      'Back-tested on 24 months: typical error 12%. 78% of actuals fell inside this range.'
    )
  ).toBeInTheDocument();
  expect(screen.queryByText(/rising|falling/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Wide range/)).not.toBeInTheDocument();
});

it('still shows the range when there is no back-test, and flags a wide range', async () => {
  renderPrices([series({accuracy: null, rangeWidthBps: 5000})]);
  await openForecast('Local rice');
  expect(await screen.findByText('No back-test yet')).toBeInTheDocument();
  expect(screen.getByText('₦1,200')).toBeVisible();
  expect(screen.getByText('Wide range, low confidence.')).toBeInTheDocument();
});

it('explains missing prices and links to the calendar-based assessment', async () => {
  renderPrices([]);
  await openForecast('Yam');
  expect(await screen.findByRole('link', {name: 'View supply and availability'})).toHaveAttribute(
    'href',
    '/market/supply'
  );
  expect(await screen.findByText('No published price forecast')).toBeInTheDocument();
  expect(
    screen.getByText(
      'There are no recorded prices for this commodity. Approved crop calendars feed the supply assessment.'
    )
  ).toBeInTheDocument();
});

it('pages through commodities and opens forecasts in a separate dialog', async () => {
  const user = userEvent.setup();
  const foods = Array.from({length: 26}, (_, index) => {
    const code = String(index + 1).padStart(2, '0');
    return {...yam, id: code, code, name: `Food ${code}`};
  });
  renderPrices([], foods);
  await screen.findByText('Food 01');
  expect(screen.queryByText('Food 26')).toBeNull();
  await user.click(screen.getByRole('button', {name: 'Page 3'}));
  expect(screen.queryByText('Food 01')).toBeNull();
  await openForecast('Food 26');
  expect(await screen.findByRole('dialog', {name: 'Food 26 forecast'})).toBeVisible();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.type(screen.getByRole('searchbox', {name: 'Search commodities'}), 'Food 01');
  expect(await screen.findByText('Food 01')).toBeVisible();
});
