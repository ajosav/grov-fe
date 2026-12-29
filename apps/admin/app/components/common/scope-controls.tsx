import {RefreshCw} from 'lucide-react';

import {useMyStores, useProductAnalyticsRefresh} from '@pikazz/hooks';
import {Button, cn, PeriodPicker} from '@pikazz/ui';

import {StoreFilter} from './store-filter';
import type {ReportScope} from './use-report-scope';

export interface ScopeControlsProps {
  scope: ReportScope;
  className?: string;
}

/**
 * Location, period and refresh for a page of figures. One set per page, so every section on it
 * covers the same days and stores.
 */
export function ScopeControls({scope, className}: ScopeControlsProps) {
  const stores = useMyStores();
  const {refresh, refreshing} = useProductAnalyticsRefresh();
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <StoreFilter value={scope.storeId} stores={stores.data?.stores} onChange={scope.setStoreId} />
      <PeriodPicker value={scope.period} onChange={scope.setPeriod} />
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Refresh the numbers"
        disabled={refreshing}
        onClick={() => void refresh()}
      >
        <RefreshCw
          aria-hidden
          className={refreshing ? 'animate-spin motion-reduce:animate-none' : undefined}
        />
      </Button>
    </div>
  );
}
