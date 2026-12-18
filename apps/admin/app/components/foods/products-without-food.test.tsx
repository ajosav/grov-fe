import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {Api} from '@grov/api';
import {renderRoutes} from '@grov/test-utils';

import {ProductsWithoutFood} from './products-without-food';

it('defaults to ten unlinked products and resets the page when the page size changes', async () => {
  const products = Array.from({length: 26}, (_, index) => ({
    id: String(index),
    displayName: `Product ${index + 1}`,
    categoryName: 'Grains',
  }));
  let finishFetch!: () => void;
  const pending = new Promise<void>(resolve => {
    finishFetch = resolve;
  });
  const api = {
    me: {get: async () => ({access: {admin: {permissions: []}}})},
    adminFoods: {
      productsWithoutFood: async (cursor?: string) => {
        if (cursor) await pending;
        return {
          data: cursor ? products.slice(15) : products.slice(0, 15),
          meta: {nextCursor: cursor ? null : 'more'},
        };
      },
    },
  } as unknown as Partial<Api>;
  renderRoutes([{path: '/', Component: ProductsWithoutFood}], {api});
  expect(await screen.findByText('Loading more records…')).toBeVisible();
  finishFetch();
  await screen.findByText('1–10 of 26');
  expect(screen.queryByText('Product 11')).toBeNull();
  await userEvent.click(screen.getByRole('button', {name: 'Page 2'}));
  expect(screen.getByText('Product 11')).toBeVisible();
  expect(screen.queryByText('Product 1')).toBeNull();
  Element.prototype.scrollIntoView = vi.fn();
  screen.getByRole('combobox', {name: 'Records per page'}).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.click(screen.getByRole('option', {name: '25'}));
  expect(screen.getByText('Product 25')).toBeVisible();
  expect(screen.getByText('Product 1')).toBeVisible();
});
