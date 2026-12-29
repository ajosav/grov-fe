import {render, screen} from '@testing-library/react';
import {expect, it} from 'vitest';

import {CropMonthStrip} from './crop-month-strip';
import {SupplyClassChip} from './supply-class-chip';

it('provides a text alternative for each phase including unspecified months', () => {
  render(
    <CropMonthStrip
      selection={{
        plantingMonths: [],
        harvestMonths: [11, 12],
        peakHarvestMonths: [12],
        leanMonths: [],
      }}
    />
  );
  const strip = screen.getByRole('figure', {name: 'Crop calendar'});
  expect(strip).toHaveTextContent('Harvest: November, December');
  expect(strip).toHaveTextContent('Peak harvest: December');
  expect(strip).toHaveTextContent('Planting: No months specified');
});

it('uses the evidence label when the rainfall gate is absent', () => {
  render(<SupplyClassChip supplyClass="HIGH_RISK" />);
  expect(screen.getByText('Not enough evidence yet')).toBeVisible();
});
