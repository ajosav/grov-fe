import {useSearchParams} from 'react-router';

import {PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';

import type {ReportScope} from '../common/use-report-scope';
import {ComingSoonCard} from './coming-soon-card';
import {InsightsModal} from './insights-modal';
import {type InsightSection, readInsightSection} from './insights-sections';
import {SeasonListCard} from './season-list-card';
import {SeasonSummaryCard} from './season-summary-card';
import {StockTimelineCard} from './stock-timeline-card';
import {SuggestedActions} from './suggested-actions';
import {useSeasonalFoods} from './use-seasonal-foods';
import {useStockTimeline} from './use-stock-timeline';

export interface IntelligenceOverviewProps {
  scope: ReportScope;
}

/**
 * Market intelligence: what the season means, what to stock and when, what is coming into and
 * going out of season, what the rules suggest, and the market feeds still to connect (doc 38).
 * "View all" on any card opens the large view (`?insight=<section>`, so a section can be shared).
 */
export function IntelligenceOverview({scope}: IntelligenceOverviewProps) {
  const {can} = usePermissions();
  const canSeason = can(PERMISSIONS.FOODS.READ);
  const canCatalogue = can(PERMISSIONS.PRODUCTS.READ);
  const [params, setParams] = useSearchParams();
  const section = readInsightSection(params.get('insight'));
  const open = (next: InsightSection | null) =>
    setParams(
      previous => {
        const copy = new URLSearchParams(previous);
        if (next) copy.set('insight', next);
        else copy.delete('insight');
        return copy;
      },
      {replace: true, preventScrollReset: true}
    );

  const season = useSeasonalFoods(canSeason);
  const stock = useStockTimeline(scope, canCatalogue);

  return (
    <div className="grid gap-10">
      {canSeason ? (
        <section aria-labelledby="intelligence-season-title" className="grid gap-4">
          <SectionTitle
            id="intelligence-season-title"
            title="Season"
            description="Where every food we sell sits in its growing year, on Lagos time."
          />
          <SeasonSummaryCard
            summary={season.summary}
            month={season.month}
            loading={season.loading}
            failed={Boolean(season.error)}
            onOpen={open}
          />
          <div className="grid gap-4 lg:grid-cols-3">
            <SeasonListCard
              title="In season now"
              kind="in-season"
              foods={[...season.summary.inSeason]}
              loading={season.loading}
              empty="Nothing is in season with more than two months to go."
              onViewAll={() => open('in-season')}
            />
            <SeasonListCard
              title="Going out of season"
              kind="leaving"
              foods={season.summary.leaving}
              loading={season.loading}
              empty="No season ends within two months."
              onViewAll={() => open('leaving')}
            />
            <SeasonListCard
              title="Coming into season"
              kind="coming"
              foods={season.summary.coming}
              loading={season.loading}
              empty="No season starts within two months."
              onViewAll={() => open('coming')}
            />
          </div>
        </section>
      ) : null}

      {canCatalogue ? (
        <section aria-labelledby="intelligence-stock-title" className="grid gap-4">
          <SectionTitle
            id="intelligence-stock-title"
            title="Stock and demand"
            description="How long stock lasts at the current pace of sales, and what the rules suggest doing about it."
          />
          <div className="grid gap-4 xl:grid-cols-5">
            <StockTimelineCard
              className="xl:col-span-3"
              covers={stock.covers}
              periodDays={stock.periodDays}
              loading={stock.loading}
              error={stock.error}
              onRetry={() => void stock.refetch()}
              onViewAll={() => open('stock')}
            />
            <SuggestedActions
              className="xl:col-span-2"
              scope={scope}
              limit={4}
              onViewAll={() => open('suggestions')}
            />
          </div>
        </section>
      ) : null}

      {canCatalogue ? (
        <section aria-labelledby="intelligence-market-title" className="grid gap-4">
          <SectionTitle
            id="intelligence-market-title"
            title="Market"
            description="Wholesale prices, supply and arrivals. These fill in as each data source is connected; nothing here is estimated until then."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <ComingSoonCard
              title="Market prices"
              description="Wholesale price moves for the foods you sell, with the evidence behind each."
              planned={['Price moves', 'Unusual prices', 'Price vs market']}
              onViewAll={() => open('market')}
            />
            <ComingSoonCard
              title="Scarcity and opportunities"
              description="Where supply is tight, and what is worth buying ahead of the season."
              planned={['Scarcity risks', 'Buy and store', 'Harvest calendar']}
              onViewAll={() => open('market')}
            />
          </div>
        </section>
      ) : null}

      <InsightsModal
        section={section}
        onSectionChange={open}
        onClose={() => open(null)}
        scope={scope}
        summary={season.summary}
        month={season.month}
        covers={stock.covers}
        periodDays={stock.periodDays}
        canSeason={canSeason}
        canCatalogue={canCatalogue}
      />
    </div>
  );
}

function SectionTitle({id, title, description}: {id: string; title: string; description: string}) {
  return (
    <div className="grid gap-0.5">
      <h2 id={id} className="text-title-sm">
        {title}
      </h2>
      <p className="text-body-sm text-ink-muted">{description}</p>
    </div>
  );
}
