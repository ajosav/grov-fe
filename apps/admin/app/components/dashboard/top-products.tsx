import {ArrowRight, Trophy} from 'lucide-react';
import {Link} from 'react-router';

import {useCatalogueAnalytics} from '@pikazz/hooks';
import {errorMessage} from '@pikazz/shared';
import {Button, Panel, Skeleton} from '@pikazz/ui';

import {paths} from '../../paths';
import {RankedProducts} from '../catalogue/analytics/ranked-products';
import type {ReportScope} from '../common/use-report-scope';

export interface TopProductsProps {
  scope: ReportScope;
  className?: string;
}

/** The five products that brought in the most this period. */
export function TopProducts({scope, className}: TopProductsProps) {
  const analytics = useCatalogueAnalytics({...scope.range, storeId: scope.storeId});
  const data = analytics.data;
  return (
    <Panel
      className={className}
      title={
        <span className="flex items-center gap-2">
          <Trophy aria-hidden className="size-4 text-palm-strong" /> Top products
        </span>
      }
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link to={`${paths.products}?view=best_performing`}>
            See all <ArrowRight aria-hidden />
          </Link>
        </Button>
      }
    >
      {analytics.isError ? (
        <p className="text-body-sm text-ink-muted">{errorMessage(analytics.error)}</p>
      ) : !data ? (
        <Skeleton className="h-44" />
      ) : (
        <RankedProducts items={data.topProducts.slice(0, 5)} empty="No sales in this period." />
      )}
    </Panel>
  );
}
