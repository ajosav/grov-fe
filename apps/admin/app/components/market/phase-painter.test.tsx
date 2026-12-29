import {useState} from 'react';

import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {phases} from '../../lib/market/calendar';
import {PhasePainter} from './phase-painter';

const harvest = phases.find(({field}) => field === 'harvestMonths') as (typeof phases)[number];

function Harness({initial = []}: {initial?: number[]}) {
  const [months, setMonths] = useState(initial);
  return <PhasePainter phase={harvest} selected={months} onChange={setMonths} />;
}

it('is one Tab stop that lands on the first chosen month, and arrows move between months', async () => {
  const user = userEvent.setup();
  render(<Harness initial={[10, 11]} />);
  await user.tab(); // the Clear button comes first
  await user.tab();
  const october = screen.getByRole('button', {name: 'October'});
  expect(october).toHaveFocus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('button', {name: 'November'})).toHaveFocus();
  await user.keyboard('{End}');
  expect(screen.getByRole('button', {name: 'December'})).toHaveFocus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('button', {name: 'January'})).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('button', {name: 'January'})).not.toHaveFocus();
});

const pressed = (name: string) =>
  screen.getByRole('button', {name}).getAttribute('aria-pressed') === 'true';

it('picks a run with two clicks: first month, then last', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  expect(screen.getByRole('group', {name: 'Harvest months'})).toBeInTheDocument();
  await user.click(screen.getByRole('button', {name: 'January'}));
  expect(screen.getByText('January chosen. Now pick the last month.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', {name: 'May'}));
  for (const month of ['January', 'February', 'March', 'April', 'May'])
    expect(pressed(month)).toBe(true);
  expect(pressed('June')).toBe(false);
  expect(screen.getByText('Jan to May')).toBeInTheDocument();
});

it('wraps past December when the last month comes earlier in the year', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(screen.getByRole('button', {name: 'November'}));
  await user.click(screen.getByRole('button', {name: 'February'}));
  for (const month of ['November', 'December', 'January', 'February'])
    expect(pressed(month)).toBe(true);
  expect(pressed('March')).toBe(false);
  expect(screen.getByText('Nov to Feb')).toBeInTheDocument();
});

it('starts a new run on the next pick, clears a lone month, and has a Clear button', async () => {
  const user = userEvent.setup();
  render(<Harness initial={[3, 4, 5]} />);
  await user.click(screen.getByRole('button', {name: 'August'}));
  expect(pressed('March')).toBe(false);
  expect(pressed('August')).toBe(true);
  await user.keyboard('{Escape}');
  expect(screen.getByText('Aug', {selector: '[aria-live]'})).toBeInTheDocument();
  await user.click(screen.getByRole('button', {name: 'August'}));
  expect(screen.getByText('Not set')).toBeInTheDocument();
  await user.click(screen.getByRole('button', {name: 'June'}));
  await user.click(screen.getByRole('button', {name: 'July'}));
  await user.click(screen.getByRole('button', {name: 'Clear harvest months'}));
  expect(screen.getByText('Not set')).toBeInTheDocument();
});
