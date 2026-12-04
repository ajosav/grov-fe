import type {ReactNode} from 'react';

import type {useFoodPerformance} from '@grov/hooks';
import type {AdminStoreOption, FoodDetail, FoodPerformance} from '@grov/models';
import {errorMessage} from '@grov/shared';
import {Alert, Button} from '@grov/ui';

import {longDay, type PeriodValue} from '../../../lib/catalogue/insight-format';
import {ProductReportToolbar} from '../../catalogue/product/product-report-toolbar';

/** What the workspace hands every reporting tab: the food, its report, and the window in the URL. */
export interface FoodReportProps {
  food: FoodDetail;
  report: ReturnType<typeof useFoodPerformance>;
  period: PeriodValue;
  onPeriod: (period: PeriodValue) => void;
  storeId: string | undefined;
  onStore: (storeId: string | undefined) => void;
  stores: readonly AdminStoreOption[] | undefined;
}

export interface FoodReportToolbarProps {
  title: string;
  data: FoodPerformance | undefined;
  period: PeriodValue;
  onPeriod: (period: PeriodValue) => void;
  storeId: string | undefined;
  onStore: (storeId: string | undefined) => void;
  stores: readonly AdminStoreOption[] | undefined;
  children?: ReactNode;
}

/** The tab's title and window on the left, location and period on the right. */
export function FoodReportToolbar({title, data, children, ...filters}: FoodReportToolbarProps) {
  return (
    <ProductReportToolbar
      title={title}
      description={
        data
          ? `${longDay(data.period.from)} – ${longDay(data.period.to)}, compared with the ${data.period.days} days before`
          : undefined
      }
      {...filters}
    >
      {children}
    </ProductReportToolbar>
  );
}

export function FoodReportError({error, onRetry}: {error: unknown; onRetry: () => void}) {
  return (
    <Alert tone="danger" title="Couldn’t load this food’s numbers">
      <div className="flex flex-wrap items-center gap-3">
        {errorMessage(error)}
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </Alert>
  );
}
