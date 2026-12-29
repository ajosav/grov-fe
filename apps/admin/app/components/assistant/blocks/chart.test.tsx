import {render, screen} from '@testing-library/react';

import type {AssistantAdminChart} from '@pikazz/models';

import {AssistantChart} from './chart';

const block: AssistantAdminChart = {
  blockId: 'chart-1',
  type: 'chart',
  data: {
    title: 'Daily sales revenue',
    asOf: '2026-11-29T09:00:00.000Z',
    scope: 'At Lekki store',
    kind: 'bar',
    valueLabel: 'Revenue',
    points: [
      {label: 'Mon 23 Nov', value: 3500, display: '₦3,500'},
      {label: 'Tue 24 Nov', value: 3500, display: '₦3,500'},
      {label: 'Wed 25 Nov', value: 4200.5, display: '₦4,200.50'},
    ],
  },
};

it('formats values from their unit, so equal days do not share a lookup', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  );
  render(<AssistantChart block={block} />);
  expect(screen.getAllByText('₦3,500').length).toBeGreaterThanOrEqual(2);
  vi.unstubAllGlobals();
});
