import type {AssistantAdminKpiCards} from '@pikazz/models';
import {StatStrip} from '@pikazz/ui';

import {BlockSurface} from './block-surface';

export function KpiCards({block}: {block: AssistantAdminKpiCards}) {
  const {title, scope, asOf, items} = block.data;
  return (
    <BlockSurface title={title} scope={scope} at={asOf}>
      <StatStrip
        stats={items.map(({key, label, value, change}) => ({
          key,
          label,
          value,
          hint: change ? `${change.display} vs previous period` : undefined,
        }))}
      />
    </BlockSurface>
  );
}
