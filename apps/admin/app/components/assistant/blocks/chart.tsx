import type {AssistantAdminChart} from '@grov/models';
import {ColumnChart, TrendChart} from '@grov/ui';

import {BlockSurface} from './block-surface';

export function AssistantChart({block}: {block: AssistantAdminChart}) {
  const {title, scope, asOf, kind, points, valueLabel} = block.data;
  const formatValue = (value: number) =>
    points.find(point => point.value === value)?.display ?? value.toLocaleString('en-NG');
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
