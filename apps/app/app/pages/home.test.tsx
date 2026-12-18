import {fireEvent, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {meFixture, renderRoutes} from '@grov/test-utils';

import Home from './home';

async function openHome() {
  const get = vi
    .fn()
    .mockResolvedValueOnce(meFixture())
    .mockResolvedValue(meFixture({firstName: 'Ada'}));
  renderRoutes([{path: '/', Component: Home}], {
    api: {me: {get, update: vi.fn(), acceptConsent: vi.fn()}},
  });
  const hero = await screen.findByText('Welcome back, Ngozi');
  return {get, hero};
}

const touch = (clientY: number, clientX = 0) => ({touches: [{clientY, clientX}]});

it('refreshes the greeting only after releasing a long pull', async () => {
  const {hero, get} = await openHome();
  fireEvent.touchStart(hero, touch(0));
  fireEvent.touchMove(hero, touch(100));
  expect(screen.getByText('Release to refresh')).toBeVisible();
  expect(get).toHaveBeenCalledTimes(1);
  fireEvent.touchEnd(hero);
  expect(screen.getByText('Refreshing…')).toBeVisible();
  await screen.findByText('Welcome back, Ada');
  expect(get).toHaveBeenCalledTimes(2);
  expect(screen.queryByText('Refreshing…')).toBeNull();
});

it('ignores short, horizontal, cancelled and scrolled pulls', async () => {
  const {hero, get} = await openHome();
  for (const point of [touch(30), touch(90, 120)]) {
    fireEvent.touchStart(hero, touch(0));
    fireEvent.touchMove(hero, point);
    fireEvent.touchEnd(hero);
  }
  fireEvent.touchStart(hero, touch(0));
  fireEvent.touchMove(hero, touch(100));
  fireEvent.touchCancel(hero);
  vi.stubGlobal('scrollY', 50);
  try {
    fireEvent.touchStart(hero, touch(0));
    fireEvent.touchMove(hero, touch(100));
    fireEvent.touchEnd(hero);
  } finally {
    vi.unstubAllGlobals();
  }
  expect(get).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('status')).toBeNull();
});

it('also refreshes on a mouse drag', async () => {
  const {hero} = await openHome();
  fireEvent.mouseDown(hero, {clientY: 10});
  fireEvent.mouseMove(hero, {buttons: 1, clientY: 120});
  fireEvent.mouseUp(hero);
  await screen.findByText('Welcome back, Ada');
});

it('allows keyboard refresh and keeps focus on the control', async () => {
  const user = userEvent.setup();
  await openHome();
  await user.tab();
  const button = screen.getByRole('button', {name: 'Refresh home'});
  expect(button).toHaveFocus();
  await user.keyboard('{Enter}');
  await screen.findByText('Welcome back, Ada');
  expect(button).toHaveFocus();
});
