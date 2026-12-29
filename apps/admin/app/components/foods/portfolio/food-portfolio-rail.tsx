import {ArrowRight} from 'lucide-react';
import {Link} from 'react-router';

import type {FoodPortfolioSummary} from '@pikazz/models';
import {ChangeBadge, formatNaira, Skeleton, StatRail} from '@pikazz/ui';

import {formatBps, formatCount, longDay} from '../../../lib/catalogue/insight-format';
import {FOOD_GROUP_LABEL} from '../../../lib/foods/food-labels';
import type {FoodLens} from '../../../lib/foods/food-portfolio-view';
import {paths} from '../../../paths';

export interface FoodPortfolioRailProps {
  summary: FoodPortfolioSummary | undefined;
  loading: boolean;
  lens: FoodLens;
  onLens: (lens: FoodLens) => void;
}

/**
 * The portfolio's figures beside the list: what food earned, how the foods split, and what needs a
 * hand. Each portfolio row is a filter for the list (picking it again clears it).
 */
export function FoodPortfolioRail({summary: s, loading, lens, onLens}: FoodPortfolioRailProps) {
  const toggle = (next: FoodLens) => onLens(lens === next ? 'all' : next);
  const live = s ? s.foods.total - s.foods.retired : 0;
  const link = (to: string, label: string) => (
    <Link to={to} className="inline-flex items-center gap-1 hover:text-ink">
      {label} <ArrowRight aria-hidden />
    </Link>
  );

  return (
    <StatRail
      loading={loading}
      sections={[
        {
          key: 'sales',
          title: 'Food sales',
          meta: s ? `${longDay(s.period.from)} – ${longDay(s.period.to)}` : undefined,
          visual: (
            <div className="grid gap-1">
              <span className="text-body-sm text-ink-muted">Revenue from food</span>
              {loading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-title-lg tabular">
                    {s ? formatNaira(s.revenue.value) : '—'}
                  </span>
                  {s?.revenue.changeBps ? <ChangeBadge bps={s.revenue.changeBps} /> : null}
                </span>
              )}
              <span className="text-chip text-ink-muted tabular">
                {s?.revenueCoverageBps === null || s?.revenueCoverageBps === undefined
                  ? 'No sales in the period'
                  : `${formatBps(s.revenueCoverageBps, 0)} of all sales`}
              </span>
            </div>
          ),
          rows: [
            {
              key: 'orders',
              label: 'Orders with food',
              value: s ? formatCount(s.orders.value) : '—',
              changeBps: s?.orders.changeBps,
            },
            {
              key: 'selling',
              label: 'Foods selling',
              info: 'Foods with at least one sale in the period.',
              value: s ? `${formatCount(s.sold)} of ${formatCount(live)}` : '—',
            },
            {
              key: 'planning',
              label: 'Households planning',
              info: 'Households with any food in their current or next plan.',
              value: s ? formatCount(s.plannedHouseholds) : '—',
            },
          ],
        },
        {
          key: 'portfolio',
          title: 'Portfolio',
          meta: s ? `${formatCount(live)} foods` : undefined,
          rows: [
            {
              key: 'selling',
              label: 'With products',
              tone: 'leaf',
              value: s ? formatCount(s.withProducts) : '—',
              selected: lens === 'selling',
              onSelect: () => toggle('selling'),
            },
            {
              key: 'unlinked',
              label: 'No products',
              tone: 'flame',
              info: 'Nothing on the shelf supplies them, so they can’t be sold or stocked.',
              value: s ? formatCount(s.withoutProducts) : '—',
              selected: lens === 'unlinked',
              onSelect: () => toggle('unlinked'),
            },
            {
              key: 'out',
              label: 'Out of stock',
              tone: 'flame',
              info: 'Nothing available anywhere the food’s products are counted.',
              value: s ? formatCount(s.outOfStock) : '—',
              selected: lens === 'out',
              onSelect: () => toggle('out'),
            },
            {
              key: 'low',
              label: 'Running low',
              tone: 'palm',
              info: 'At least one store is at or under its low level, or out.',
              value: s ? formatCount(s.lowStock) : '—',
              selected: lens === 'low',
              onSelect: () => toggle('low'),
            },
            {
              key: 'setup',
              label: 'Needs setup',
              tone: 'palm',
              info: 'Missing products, a season, confirmed allergens or an approved market profile.',
              value: s ? formatCount(s.gaps.needsSetup) : '—',
              selected: lens === 'setup',
              onSelect: () => toggle('setup'),
            },
            {
              key: 'season',
              label: 'In season now',
              tone: 'leaf',
              value: s ? formatCount(s.inSeason) : '—',
              hint: s ? `${formatCount(s.forecastEligible)} ready to forecast` : undefined,
              selected: lens === 'in_season',
              onSelect: () => toggle('in_season'),
            },
          ],
        },
        {
          key: 'groups',
          cards: [
            {
              title: 'Revenue by food group',
              rows: (s?.byGroup ?? []).slice(0, 6).map(group => ({
                key: group.foodGroup,
                label: FOOD_GROUP_LABEL[group.foodGroup],
                hint: `${group.foods} food${group.foods === 1 ? '' : 's'}`,
                value: formatNaira(group.revenue.kobo),
              })),
              empty: 'No foods yet.',
            },
            {
              title: 'Waiting on someone',
              action: link(paths.foodSetup, 'Setup gaps'),
              rows: [
                {
                  key: 'products',
                  label: 'Products not linked to a food',
                  value: s ? formatCount(s.unlinkedProducts) : '—',
                },
                {
                  key: 'pending',
                  label: 'Market profiles to approve',
                  value: s ? formatCount(s.gaps.commodityPending) : '—',
                },
                {
                  key: 'allergens',
                  label: 'Allergens to confirm',
                  value: s ? formatCount(s.gaps.allergensUnchecked) : '—',
                },
              ],
            },
          ],
          note: 'A food’s numbers add up its linked products. Quantities count only products sold in the food’s own unit.',
        },
      ]}
    />
  );
}
