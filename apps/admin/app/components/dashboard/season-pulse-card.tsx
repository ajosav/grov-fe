import {ArrowRight, CalendarMinus, CalendarPlus, Leaf, LineChart, Sprout} from 'lucide-react';
import {Link} from 'react-router';

import {Badge, Button, cn, Panel, Skeleton} from '@grov/ui';

import {MONTH_LABELS, MONTH_NAMES} from '../../lib/dashboard/season';
import {paths} from '../../paths';
import type {InsightSection} from '../intelligence/insights-sections';
import {useSeasonalFoods} from '../intelligence/use-seasonal-foods';

const GROUPS: {
  section: InsightSection;
  label: string;
  icon: typeof Leaf;
  well: string;
  pick: (s: ReturnType<typeof useSeasonalFoods>['summary']) => number;
}[] = [
  {
    section: 'in-season',
    label: 'In season',
    icon: Leaf,
    well: 'bg-leaf-tint text-leaf-strong',
    pick: s => s.inSeason.length,
  },
  {
    section: 'leaving',
    label: 'Leaving soon',
    icon: CalendarMinus,
    well: 'bg-palm-tint text-palm-strong',
    pick: s => s.leaving.length,
  },
  {
    section: 'coming',
    label: 'Coming soon',
    icon: CalendarPlus,
    well: 'bg-sky-tint text-sky-strong',
    pick: s => s.coming.length,
  },
];

const insightPath = (section: InsightSection) => `${paths.marketIntelligence}?insight=${section}`;

export interface SeasonPulseCardProps {
  className?: string;
}

/** The season at a glance, with a way into Market intelligence for the detail. */
export function SeasonPulseCard({className}: SeasonPulseCardProps) {
  const season = useSeasonalFoods(true);
  const month = season.month;
  return (
    <Panel
      className={className}
      title={
        <span className="flex items-center gap-2">
          <Sprout aria-hidden className="size-4 text-leaf-strong" /> Season and market
        </span>
      }
      description={`Now: ${MONTH_NAMES[month - 1]}`}
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link to={paths.marketIntelligence}>
            Open <ArrowRight aria-hidden />
          </Link>
        </Button>
      }
    >
      <div className="grid gap-4">
        <ol
          aria-label={`Months of the year, now ${MONTH_NAMES[month - 1]}`}
          className="grid grid-cols-12 gap-1"
        >
          {MONTH_LABELS.map((label, index) => {
            const current = index + 1 === month;
            return (
              <li
                key={label}
                aria-current={current ? 'date' : undefined}
                className="grid justify-items-center gap-1 text-center"
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-1.5 w-full rounded-pill',
                    current
                      ? 'bg-flame'
                      : index + 1 < month
                        ? 'bg-line-strong'
                        : 'bg-surface-sunken'
                  )}
                />
                <span
                  className={cn(
                    'text-chip',
                    current ? 'text-flame-strong' : 'font-normal text-ink-muted'
                  )}
                >
                  {label.slice(0, 1)}
                  <span className="sr-only">{label.slice(1)}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <ul className="grid gap-2">
          {GROUPS.map(group => {
            const Icon = group.icon;
            return (
              <li key={group.section}>
                <Link
                  to={insightPath(group.section)}
                  className="flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4',
                      group.well
                    )}
                  >
                    <Icon />
                  </span>
                  <span className="flex-1 text-body-sm">{group.label}</span>
                  {season.loading ? (
                    <Skeleton className="h-5 w-8" />
                  ) : (
                    <span className="text-body font-semibold tabular">
                      {season.error ? '—' : group.pick(season.summary)}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-3 rounded-md border border-dashed border-line-strong px-3 py-2.5">
          <LineChart aria-hidden className="size-4 shrink-0 text-ink-muted" />
          <p className="flex-1 text-body-sm text-ink-muted">Wholesale prices and supply signals</p>
          <Badge>Coming soon</Badge>
        </div>
      </div>
    </Panel>
  );
}
