import {act, render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {AssistantActivity as Activity} from '../../lib/assistant/activity';
import {AssistantActivity} from './assistant-activity';

const START = Date.UTC(2026, 10, 29, 9, 0, 0);

const activity: Activity = {
  startedAt: START,
  entries: [
    {
      kind: 'thought',
      id: 'a1',
      title: 'Checking low stock',
      text: 'Stock levels at this store come first.',
      at: START + 400,
    },
    {
      kind: 'step',
      id: 'a2',
      icon: 'search',
      text: 'Looking through stock',
      chip: 'Rice',
      at: START + 1400,
    },
    {
      kind: 'step',
      id: 'a3',
      icon: 'lookup',
      text: 'Checking batches near expiry',
      at: START + 2000,
    },
  ],
};

describe('AssistantActivity', () => {
  beforeEach(() => {
    vi.useFakeTimers({shouldAdvanceTime: true});
    vi.setSystemTime(START + 3000);
  });
  afterEach(() => vi.useRealTimers());

  it('shows one live line while running and opens into the timeline', async () => {
    const user = userEvent.setup({advanceTimers: vi.advanceTimersByTime});
    render(<AssistantActivity activity={activity} running />);
    const toggle = screen.getByRole('button', {name: /Checking batches near expiry…/});
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('· 3s')).toBeVisible();

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText('· 5s')).toBeVisible();

    await user.click(toggle);
    const list = screen.getByRole('list', {name: 'Reply activity'});
    expect(within(list).getByText('Checking low stock')).toBeVisible();
    expect(within(list).getByText('· 1s')).toBeVisible();
    expect(within(list).getByText('Searched 1 list, checked 1 source')).toBeVisible();
    expect(within(list).getByText('Rice')).toBeVisible();
  });

  it('collapses to a summary once the reply is done', () => {
    render(<AssistantActivity activity={{...activity, endedAt: START + 53_000}} running={false} />);
    expect(screen.getByRole('button', {name: 'Completed 2 steps in 53s'})).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('says thinking before anything arrives and is not expandable', () => {
    render(<AssistantActivity activity={{startedAt: START, entries: []}} running />);
    expect(screen.getByText('Thinking…')).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
