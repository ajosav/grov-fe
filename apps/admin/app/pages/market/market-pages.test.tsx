import {screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {Api} from '@grov/api';
import {type PermissionKey, PERMISSIONS} from '@grov/models';
import {renderRoutes} from '@grov/test-utils';

import CropCalendar from './crop-calendar';
import CropCalendarReview from './crop-calendar-review';
import Supply from './supply';

it('announces supply loading, then links an empty assessment list to the calendar', async () => {
  renderRoutes([{path: '/', Component: Supply}], {
    api: {adminMarketSupply: {list: vi.fn().mockResolvedValue([])}},
  });
  expect(screen.getByRole('status', {name: 'Loading supply assessments'})).toBeInTheDocument();
  expect(await screen.findByRole('link', {name: 'Open crop calendar'})).toHaveAttribute(
    'href',
    '/market/crop-calendar'
  );
});

it('shows an error when the assessment request fails', async () => {
  renderRoutes([{path: '/', Component: Supply}], {
    api: {adminMarketSupply: {list: vi.fn().mockRejectedValue(new Error())}},
  });
  expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
});

function renderCalendar(
  permissions: PermissionKey[],
  harvestMonths: number[] = [],
  season: 'MAIN' | 'SECOND' = 'MAIN'
) {
  const row = {
    id: 'entry',
    commodity: {name: 'White maize', code: 'MAIZE_WHITE'},
    state: 'Kano',
    season,
    updatedAt: '2026-12-06',
    confidence: 'LOW',
    status: 'PROPOSED',
    plantingMonths: [],
    harvestMonths,
    peakHarvestMonths: [],
    leanMonths: [],
  };
  const review = vi.fn().mockResolvedValue({...row, status: 'RETIRED'});
  const update = vi.fn().mockResolvedValue(row);
  const approveSeeded = vi
    .fn()
    .mockResolvedValue({approved: 12, skipped: [{id: 'x', reason: 'edited'}]});
  const list = vi.fn().mockResolvedValue({data: [row], meta: {nextCursor: null}});
  const api = {
    me: {get: async () => ({access: {admin: {permissions}}})},
    adminMarketCommodities: {list: vi.fn().mockResolvedValue({data: [], meta: {nextCursor: null}})},
    adminMarketCropCalendar: {list, review, update, approveSeeded},
  } as unknown as Partial<Api>;
  return {
    ...renderRoutes([{path: '/', Component: CropCalendarReview}], {
      api,
      initialPath: '/?group=none',
    }),
    review,
    list,
    update,
    approveSeeded,
  };
}

it.each([
  {permissions: [], edit: false, review: false},
  {permissions: [PERMISSIONS.MARKET.DATA_MANAGE], edit: true, review: false},
  {permissions: [PERMISSIONS.MARKET.CALENDAR_APPROVE], edit: false, review: true},
])('gates each calendar action for $permissions', async ({permissions, edit, review}) => {
  renderCalendar(permissions);
  await screen.findByText('White maize · Kano');
  for (const name of ['Edit', 'Propose entry'])
    expect(!!screen.queryByRole('button', {name})).toBe(edit);
  for (const name of ['Approve', 'Retire'])
    expect(!!screen.queryByRole('button', {name})).toBe(review);
  if (review) expect(screen.getByRole('button', {name: 'Approve'})).toBeDisabled();
});

it('confirms retirement before sending the action and updates the URL filter', async () => {
  const {review, router} = renderCalendar([PERMISSIONS.MARKET.CALENDAR_APPROVE], [11]);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Retire'}));
  expect(review).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', {name: 'Retire entry'}));
  expect(review).toHaveBeenCalledWith('entry', 'retire');
  expect(router.state.location.search).toContain('status=RETIRED');
});

it('lets an editor change harvest months with the keyboard and save the proposal', async () => {
  const {update} = renderCalendar([PERMISSIONS.MARKET.DATA_MANAGE]);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Edit'}));
  const dialog = screen.getByRole('dialog');
  const harvest = within(dialog).getByRole('group', {name: 'Harvest months'});
  const november = within(harvest).getByRole('button', {name: 'November'});
  november.focus();
  await user.keyboard(' ');
  expect(november).toHaveAttribute('aria-pressed', 'true');
  await user.click(within(dialog).getByRole('button', {name: 'Save proposal'}));
  expect(update).toHaveBeenCalledWith('entry', expect.objectContaining({harvestMonths: [11]}));
});

it('says which season each entry is, so a crop planted twice shows two clear rows', async () => {
  renderCalendar([], [11], 'SECOND');
  await screen.findByText('White maize · Kano');
  expect(screen.getByText(/Second season · Updated/)).toBeInTheDocument();
});

it('asks for the season when proposing, and warns about the second season only when chosen', async () => {
  renderCalendar([PERMISSIONS.MARKET.DATA_MANAGE]);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Propose entry'}));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('Season')).toBeInTheDocument();
  expect(within(dialog).queryByText(/reads the main season only/)).not.toBeInTheDocument();
});

it('searches the calendar on the server after a pause, and clears the filters', async () => {
  const {list, router} = renderCalendar([]);
  const user = userEvent.setup();
  await screen.findByText('White maize · Kano');
  expect(list).toHaveBeenLastCalledWith(
    expect.objectContaining({status: 'PROPOSED', q: undefined})
  );
  await user.type(screen.getByRole('searchbox', {name: 'Search calendar'}), 'maize');
  await vi.waitFor(() =>
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({q: 'maize'}))
  );
  expect(router.state.location.search).toContain('q=maize');
  await user.click(screen.getByRole('button', {name: 'Clear filters'}));
  await vi.waitFor(() =>
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({q: undefined}))
  );
  expect(router.state.location.search).not.toContain('q=');
});

it('lists every status when All is chosen', async () => {
  const {list} = renderCalendar([]);
  const user = userEvent.setup();
  await screen.findByText('White maize · Kano');
  await user.click(screen.getByRole('radio', {name: 'All'}));
  await vi.waitFor(() =>
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({status: undefined}))
  );
});

describe('season guide', () => {
  afterEach(() => vi.useRealTimers());
  const entry = (name: string, state: string, status: 'APPROVED' | 'PROPOSED', months = {}) => ({
    id: name + state + status,
    commodity: {id: name, code: name.toUpperCase(), name},
    state,
    season: 'MAIN',
    updatedAt: '2026-12-06',
    confidence: 'LOW',
    status,
    plantingMonths: [5, 6],
    harvestMonths: [10, 11, 12],
    peakHarvestMonths: [11],
    leanMonths: [],
    ...months,
  });
  function renderGuide(data: ReturnType<typeof entry>[], month = '2026-11-10') {
    vi.useFakeTimers({toFake: ['Date']});
    vi.setSystemTime(new Date(month + 'T12:00:00Z'));
    const foodOf = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, '');
    // A stand-in for the server: it filters by `food`/`state` and groups by title, as the real endpoints do.
    const list = vi.fn(async (params: {food?: string; state?: string}) => ({
      data: data.filter(
        row =>
          (!params.food || foodOf(row.commodity.name) === params.food) &&
          (!params.state || row.state === params.state)
      ),
      meta: {nextCursor: null},
    }));
    const groups = vi.fn(async (params: {groupBy: 'food' | 'state'}) => {
      const byTitle = new Map<string, typeof data>();
      for (const row of data) {
        const title = params.groupBy === 'state' ? row.state : foodOf(row.commodity.name);
        byTitle.set(title, [...(byTitle.get(title) ?? []), row]);
      }
      return {
        meta: {nextCursor: null},
        data: [...byTitle].map(([title, rows]) => ({
          title,
          entries: rows.length,
          foods: new Set(rows.map(row => foodOf(row.commodity.name))).size,
          states: new Set(rows.map(row => row.state)).size,
          statusCounts: {
            proposed: rows.filter(row => row.status === 'PROPOSED').length,
            approved: rows.filter(row => row.status === 'APPROVED').length,
            retired: 0,
          },
          consensus: {
            plantingMonths: [5, 6],
            harvestMonths: [10, 11, 12],
            peakHarvestMonths: [11],
            leanMonths: [],
          },
        })),
      };
    });
    const api = {
      me: {get: async () => ({access: {admin: {permissions: [PERMISSIONS.MARKET.DATA_MANAGE]}}})},
      adminMarketSupply: {list: vi.fn().mockResolvedValue([])},
      adminMarketCommodities: {
        list: vi.fn().mockResolvedValue({data: [], meta: {nextCursor: null}}),
      },
      adminMarketCropCalendar: {list, groups},
    } as unknown as Partial<Api>;
    return {
      list,
      groups,
      ...renderRoutes(
        [
          {path: '/', Component: CropCalendar},
          {path: '/market/crop-calendar/review', Component: CropCalendarReview},
        ],
        {api}
      ),
    };
  }

  it('gives a sell point even when no lean season is set, marked as estimated', async () => {
    renderGuide([entry('Sorghum', 'Kano', 'APPROVED')], '2026-03-10');
    expect(
      await screen.findByText('Hold. Start selling in July, in 4 months.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Stock Oct to Dec (best Nov) · Hold Jan to Jun · Sell Jul to Sep (estimated)'
      )
    ).toBeInTheDocument();
  });

  it('says to sell from stock in the sell window', async () => {
    renderGuide([entry('Sorghum', 'Kano', 'APPROVED')], '2026-08-10');
    expect(await screen.findByText('Sell now')).toBeInTheDocument();
    expect(
      screen.getByText('Sell from stock. Clear it by September, before harvest starts in October.')
    ).toBeInTheDocument();
  });

  it('shows one row per food across states and varieties', async () => {
    renderGuide([
      entry('Gari (white)', 'Oyo', 'APPROVED'),
      entry('Gari (yellow)', 'Kano', 'APPROVED'),
      entry('Gari (yellow)', 'Kebbi', 'APPROVED'),
    ]);
    expect(await screen.findByRole('heading', {name: 'Gari'})).toBeInTheDocument();
    expect(screen.getAllByRole('heading', {name: 'Gari'})).toHaveLength(1);
    expect(screen.getByText('White, Yellow · 3 states')).toBeInTheDocument();
  });

  it('filters by what to do and counts each', async () => {
    renderGuide([
      entry('Sorghum', 'Kano', 'APPROVED'),
      entry('Yam', 'Benue', 'APPROVED', {harvestMonths: [3, 4], peakHarvestMonths: []}),
    ]);
    const user = userEvent.setup();
    expect(await screen.findByRole('radio', {name: 'All 2'})).toBeInTheDocument();
    expect(screen.getByRole('radio', {name: 'Stock now 1'})).toBeInTheDocument();
    await user.click(screen.getByRole('radio', {name: 'Stock now 1'}));
    expect(screen.getByRole('heading', {name: 'Sorghum'})).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name: 'Yam'})).not.toBeInTheDocument();
  });

  it('labels drafts', async () => {
    renderGuide([entry('Millet', 'Kano', 'PROPOSED'), entry('Sorghum', 'Kano', 'APPROVED')]);
    expect(await screen.findByText('Draft')).toBeInTheDocument();
  });

  it('uses route tabs like Foods, with the review queue on its own page', async () => {
    const {router} = renderGuide([entry('Sorghum', 'Kano', 'PROPOSED')]);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('link', {name: /^Review/}));
    expect(router.state.location.pathname).toBe('/market/crop-calendar/review');
    expect(await screen.findByText('Sorghum · Kano')).toBeInTheDocument();
  });

  it('groups the review queue by food so a food is not repeated per state', async () => {
    const {router} = renderGuide([
      entry('Maize (white)', 'Kano', 'PROPOSED'),
      entry('Maize (white)', 'Oyo', 'PROPOSED'),
    ]);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('link', {name: /^Review/}));
    expect(await screen.findByRole('heading', {name: /^Maize/, level: 2})).toHaveTextContent(
      '2 entries · 2 states'
    );
    await user.click(screen.getByRole('radio', {name: 'No grouping'}));
    expect(router.state.location.search).toContain('group=none');
    expect(await screen.findByText('Maize (white) · Kano')).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name: /^Maize/, level: 2})).not.toBeInTheDocument();
  });

  it('shows each food once in Review, closed, with its states one click away', async () => {
    const {list, groups} = renderGuide([
      entry('Maize (white)', 'Kano', 'PROPOSED'),
      entry('Maize (white)', 'Oyo', 'PROPOSED'),
      entry('Yam', 'Benue', 'PROPOSED'),
    ]);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('link', {name: /^Review/}));
    expect(await screen.findAllByRole('heading', {level: 2})).toHaveLength(2);
    // The server did the grouping; the client asked for foods, not for every entry.
    expect(groups).toHaveBeenLastCalledWith(expect.objectContaining({groupBy: 'food'}));
    expect(list).not.toHaveBeenCalledWith(expect.objectContaining({food: expect.anything()}));
    const maize = screen.getByRole('heading', {name: /^Maize/, level: 2}).closest('details');
    expect(maize).not.toHaveAttribute('open');
    await user.click(screen.getByRole('heading', {name: /^Maize/, level: 2}));
    expect(maize).toHaveAttribute('open');
    // Opening a food fetches just its entries, with the same filters.
    expect(await screen.findByText('Maize (white) · Oyo')).toBeInTheDocument();
    expect(list).toHaveBeenCalledWith(expect.objectContaining({food: 'Maize', status: 'PROPOSED'}));
    expect(screen.queryByText('Yam · Benue')).not.toBeInTheDocument();
  });
});
