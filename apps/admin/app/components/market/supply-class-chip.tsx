import {CircleHelp, Minus, TrendingDown, TrendingUp} from 'lucide-react';

import {Badge} from '@grov/ui';

import {supplyChip} from '../../lib/market/supply';

const icons = {neutral: CircleHelp, leaf: TrendingDown, sky: Minus, flame: TrendingUp};

export function SupplyClassChip({
  supplyClass,
  live,
}: {
  supplyClass: Parameters<typeof supplyChip>[0];
  live?: boolean;
}) {
  const {label, tone} = supplyChip(supplyClass, live);
  const Icon = icons[tone];
  return (
    <Badge tone={tone}>
      <Icon aria-hidden="true" />
      {label}
    </Badge>
  );
}
