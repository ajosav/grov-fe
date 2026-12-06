import {screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {Api} from '@grov/api';
import {type PermissionKey, PERMISSIONS} from '@grov/models';
import {renderRoutes} from '@grov/test-utils';

import CropCalendar from './crop-calendar';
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

function renderCalendar(permissions: PermissionKey[], harvestMonths: number[] = []) {
  const row = {
    id: 'entry',
    commodity: {name: 'White maize', code: 'MAIZE_WHITE'},
    state: 'Kano',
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
  const list = vi.fn().mockResolvedValue({data: [row], meta: {nextCursor: null}});
  const api = {
    me: {get: async () => ({access: {admin: {permissions}}})},
    adminMarketCommodities: {list: vi.fn().mockResolvedValue({data: [], meta: {nextCursor: null}})},
    adminMarketCropCalendar: {list, review, update},
  } as unknown as Partial<Api>;
  return {...renderRoutes([{path: '/', Component: CropCalendar}], {api}), review, list, update};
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
  expect(router.state.location.search).toBe('?status=RETIRED');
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
