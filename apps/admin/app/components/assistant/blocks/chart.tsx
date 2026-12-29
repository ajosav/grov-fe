import type {AssistantAdminChart} from '@pikazz/models';
import {ColumnChart, formatNaira, TrendChart} from '@pikazz/ui';

import {BlockSurface} from './block-surface';

export function AssistantChart({block}: {block: AssistantAdminChart}) {
  const {title, scope, asOf, kind, points, valueLabel} = block.data;
  // Format from the unit, not by finding the point with the same value: two days with the same
  // number would otherwise share one label. Money points carry naira as their value.
  const money = points.some(point => point.display.trim().startsWith('₦'));
  const formatValue = (value: number) =>
    money ? formatNaira(Math.round(value * 100)) : value.toLocaleString('en-NG');
  const props = {
    points: points.map((point, i) => ({x: String(i), value: point.value})),
    label: valueLabel,
    formatX: (x: string) => points[Number(x)]?.label ?? '',
    formatValue,
    height: 165,
  };
  return (
    <BlockSurface title={title} scope={scope} at={asOf}>
      {kind === 'line' ? <TrendChart {...props} /> : <ColumnChart {...props} />}
    </BlockSurface>
  );
}
