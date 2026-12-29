import {CircleHelp, Eye, Minus, TrendingDown, TrendingUp, TriangleAlert} from 'lucide-react';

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

/** The rule-based season watch. Not the back-tested class, and labelled as a different thing. */
export function SeasonWatchChip({watching}: {watching: boolean}) {
  return watching ? (
    <Badge tone="flame">
      <TriangleAlert aria-hidden="true" />
      Watch
    </Badge>
  ) : (
    <Badge tone="neutral">
      <Eye aria-hidden="true" />
      No trigger
    </Badge>
  );
}
