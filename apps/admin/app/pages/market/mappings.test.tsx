import {screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {Api} from '@grov/api';
import {type MarketMapping, type PermissionKey, PERMISSIONS} from '@grov/models';
import {renderRoutes} from '@grov/test-utils';

import Mappings from './mappings';

beforeAll(() => {
  // cmdk (the commodity picker) needs these; jsdom has neither.
  Element.prototype.scrollIntoView = vi.fn();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const mapping = (id: string, name: string, unit: string): MarketMapping => ({
  id,
  sourceCode: 'WFP_HDX',
  externalCommodity: name,
  externalUnit: unit,
  priceType: 'RETAIL',
  status: 'PROPOSED',
  baseQtyPerUnit: null,
  kgPerUnit: null,
  commodity: null,
  confirmationBasis: null,
  confirmedAt: null,
  confirmedBy: null,
  autoReview: null,
  autoConfirmBlocked: false,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
});

const commodity = {
  id: 'c1',
  code: 'RICE_LOCAL',
  name: 'Local rice',
  category: 'Grains',
  displayUnit: 'kg',
  storable: true,
  shelfLifeDays: null,
  status: 'ACTIVE',
  latest: [],
};

function renderMappings(permissions: PermissionKey[]) {
  let rows = [mapping('m1', 'Rice (local)', '50 KG'), mapping('m2', 'Garri', '3.3kg (1 Paint)')];
  const list = vi.fn(async () => ({data: rows, meta: {nextCursor: null}}));
  const update = vi.fn(async (id: string) => {
    const done = rows.find(row => row.id === id) as MarketMapping;
    rows = rows.filter(row => row.id !== id);
    return {...done, status: 'CONFIRMED' as const};
  });
  const autoConfirm = vi.fn(async ({dryRun}: {dryRun: boolean}) => ({
    dryRun,
    evaluated: 2,
    confirmed: 1,
    queued: 1,
    reasonCounts: {NO_FOOD: 1},
    items: [
      {
        id: 'm1',
        sourceCode: 'WFP_HDX',
        externalCommodity: 'Rice (local)',
        externalUnit: '50 KG',
        priceType: 'RETAIL' as const,
        decision: 'CONFIRM' as const,
        commodityCode: 'RICE_LOCAL',
        baseQtyPerUnit: 50000,
        score: 1,
        reasons: [],
      },
      {
        id: 'm2',
        sourceCode: 'WFP_HDX',
        externalCommodity: 'Garri',
        externalUnit: '3.3kg (1 Paint)',
        priceType: 'RETAIL' as const,
        decision: 'QUEUE' as const,
        commodityCode: null,
        baseQtyPerUnit: null,
        score: 0.2,
        reasons: ['NO_FOOD'],
      },
    ],
  }));
  const api = {
    me: {get: async () => ({access: {admin: {permissions}}})},
    adminMarketCommodities: {list: vi.fn(async () => ({data: [commodity], meta: {}}))},
    adminMarketMappings: {list, update, autoConfirm},
  } as unknown as Partial<Api>;
  renderRoutes([{path: '/', Component: Mappings}], {api});
  return {list, update, autoConfirm};
}

const manage = [PERMISSIONS.MARKET.DATA_MANAGE];

it('lists proposed mappings with the full unit text', async () => {
  const {list} = renderMappings([]);
  expect(await screen.findByText('Rice (local)')).toBeInTheDocument();
  expect(screen.getByText('3.3kg (1 Paint)')).toBeVisible();
  expect(list).toHaveBeenCalledWith({status: 'PROPOSED', cursor: undefined});
});

it('shows no controls to a viewer without manage permission', async () => {
  renderMappings([]);
  await screen.findByText('Rice (local)');
  expect(screen.queryByRole('button', {name: 'Confirm'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name: 'Ignore'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name: 'Preview auto-confirmation'})).toBeNull();
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});

it('keeps Confirm disabled until a commodity and a valid unit size are set, then confirms and removes the row', async () => {
  const {update} = renderMappings(manage);
  const user = userEvent.setup();
  await screen.findByText('Rice (local)');
  const confirm = (await screen.findAllByRole('button', {name: 'Confirm'}))[0] as HTMLElement;
  expect(confirm).toBeDisabled();

  const first = screen.getAllByRole('listitem')[0] as HTMLElement;
  await user.click(within(first).getByRole('combobox'));
  await user.click(await screen.findByRole('option', {name: /Local rice/}));
  expect(confirm).toBeDisabled();

  await user.type(within(first).getByRole('textbox', {name: /kg per unit/}), '50');
  expect(confirm).toBeEnabled();
  await user.click(confirm);

  expect(update).toHaveBeenCalledWith('m1', {
    status: 'CONFIRMED',
    commodityId: 'c1',
    kgPerUnit: '50',
  });
  expect(await screen.findByText('Garri')).toBeInTheDocument();
  expect(screen.queryByText('Rice (local)')).not.toBeInTheDocument();
});

it('ignores a proposed mapping without asking for anything else', async () => {
  const {update} = renderMappings(manage);
  const user = userEvent.setup();
  await screen.findByText('Rice (local)');
  await user.click((await screen.findAllByRole('button', {name: 'Ignore'}))[0] as HTMLElement);
  expect(update).toHaveBeenCalledWith('m1', {status: 'IGNORED'});
});

it('says what an empty proposed list means', async () => {
  const api = {
    me: {get: async () => ({access: {admin: {permissions: manage}}})},
    adminMarketCommodities: {list: vi.fn(async () => ({data: [], meta: {}}))},
    adminMarketMappings: {list: vi.fn(async () => ({data: [], meta: {nextCursor: null}}))},
  } as unknown as Partial<Api>;
  renderRoutes([{path: '/', Component: Mappings}], {api});
  expect(await screen.findByText('No mappings waiting')).toBeInTheDocument();
  expect(screen.getByText('New names from the next import appear here.')).toBeInTheDocument();
});

it('previews all sources and requires a fresh preview after changing source before applying', async () => {
  const {autoConfirm, list} = renderMappings([PERMISSIONS.MARKET.DATA_AUTOMAP]);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Preview auto-confirmation'}));
  expect(autoConfirm.mock.calls[0]?.[0]).toEqual({dryRun: true});
  await screen.findByRole('button', {name: 'Confirm eligible mappings'});
  await user.keyboard('{Escape}');
  await user.click(screen.getByText('WFP', {selector: 'button'}));
  expect(screen.queryByRole('button', {name: 'Confirm eligible mappings'})).toBeNull();
  expect(screen.queryByRole('button', {name: 'View details'})).toBeNull();
  await user.click(screen.getByRole('button', {name: 'Preview auto-confirmation'}));
  expect(autoConfirm.mock.calls[1]?.[0]).toEqual({dryRun: true, sourceCode: 'WFP_HDX'});
  const beforeApply = list.mock.calls.length;
  await user.click(await screen.findByRole('button', {name: 'Confirm eligible mappings'}));
  expect(autoConfirm.mock.calls[2]?.[0]).toEqual({dryRun: false, sourceCode: 'WFP_HDX'});
  expect(await screen.findByText(/1 confirmed · 1 queued/)).toBeVisible();
  expect(list.mock.calls.length).toBeGreaterThan(beforeApply);
});

it('shows which mappings are eligible or queued, and why', async () => {
  renderMappings([PERMISSIONS.MARKET.DATA_AUTOMAP]);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Preview auto-confirmation'}));
  const why = await screen.findByRole('list', {name: 'Why mappings were queued'});
  expect(within(why).getByText(/No food for this name yet · 1/)).toBeVisible();
  const table = screen.getByRole('table');
  expect(within(table).getByText('Eligible')).toBeVisible();
  expect(within(table).getByText('Review')).toBeVisible();
  expect(within(table).getByText('RICE_LOCAL')).toBeVisible();
});

it('says so when there is nothing to check', async () => {
  const api = {
    me: {get: async () => ({access: {admin: {permissions: [PERMISSIONS.MARKET.DATA_AUTOMAP]}}})},
    adminMarketCommodities: {list: vi.fn(async () => ({data: [], meta: {}}))},
    adminMarketMappings: {
      list: vi.fn(async () => ({data: [], meta: {nextCursor: null}})),
      autoConfirm: vi.fn(async ({dryRun}: {dryRun: boolean}) => ({
        dryRun,
        evaluated: 0,
        confirmed: 0,
        queued: 0,
        reasonCounts: {},
        items: [],
      })),
    },
  } as unknown as Partial<Api>;
  renderRoutes([{path: '/', Component: Mappings}], {api});
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Preview auto-confirmation'}));
  expect(await screen.findByText(/Nothing to check/)).toBeVisible();
});

it('shows the preview in a modal that can be closed and reopened', async () => {
  renderMappings([PERMISSIONS.MARKET.DATA_AUTOMAP]);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name: 'Preview auto-confirmation'}));
  const dialog = await screen.findByRole('dialog', {name: 'Auto-confirmation preview'});
  expect(
    within(dialog).getByText('Nothing has changed yet. Confirm to apply the eligible mappings.')
  ).toBeVisible();
  await user.click(within(dialog).getAllByRole('button', {name: 'Close'}).at(-1)!);
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(screen.getByRole('button', {name: 'View details'}));
  expect(await screen.findByRole('dialog', {name: 'Auto-confirmation preview'})).toBeVisible();
});
