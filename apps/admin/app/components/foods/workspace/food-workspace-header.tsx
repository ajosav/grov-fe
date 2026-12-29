import type {ReactNode} from 'react';

import {
  Archive,
  CalendarRange,
  Clock,
  LineChart,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Ruler,
  Shapes,
  Zap,
} from 'lucide-react';
import {Link} from 'react-router';

import {useUpdateFood} from '@pikazz/hooks';
import {
  type CommodityProfile,
  type FoodDetail,
  type FoodSetupGap,
  type FoodStatus,
  PERMISSIONS,
} from '@pikazz/models';
import {errorMessage, usePermissions} from '@pikazz/shared';
import {
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  toast,
} from '@pikazz/ui';

import {FOOD_GROUP_LABEL, seasonText, SETUP_GAP} from '../../../lib/foods/food-labels';
import {setupProgress} from '../../../lib/foods/food-setup';
import {paths} from '../../../paths';
import {FoodGlyph, FoodStatusBadge} from '../food-badges';

const LANGUAGE: Record<string, string> = {
  YO: 'Yoruba',
  IG: 'Igbo',
  HA: 'Hausa',
  PCM: 'Pidgin',
  OTHER: 'Other',
  EN: 'English',
};

function Meta({icon, label, children}: {icon: ReactNode; label: string; children: ReactNode}) {
  return (
    <div className="flex items-center gap-1.5">
      <span aria-hidden className="text-ink-muted [&_svg]:size-4">
        {icon}
      </span>
      <dt className="sr-only">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export interface FoodWorkspaceHeaderProps {
  food: FoodDetail;
  profile: CommodityProfile | null | undefined;
  inSeason: boolean | null;
  gaps: FoodSetupGap[];
  /** The checklist is only fair once products and the profile have loaded. */
  gapsKnown: boolean;
  onTab: (tab: string, section?: string) => void;
}

/** Who the food is and how ready it is to sell, plan and forecast: the same on every tab. */
export function FoodWorkspaceHeader({
  food,
  profile,
  inSeason,
  gaps,
  gapsKnown,
  onTab,
}: FoodWorkspaceHeaderProps) {
  const {can} = usePermissions();
  const update = useUpdateFood(food.id);
  const canManage = can(PERMISSIONS.FOODS.MANAGE);
  const local = food.names.filter(name => name.language !== 'EN');
  const progress = setupProgress(gaps);
  const setStatus = (status: FoodStatus, message: string) =>
    update.mutate(
      {status},
      {
        onSuccess: () => toast.success(message),
        onError: error => toast.error(errorMessage(error)),
      }
    );

  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 gap-4">
          <FoodGlyph group={food.foodGroup} className="size-16 rounded-md" />
          <div className="grid min-w-0 content-start gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-title-lg">{food.name}</h1>
              <FoodStatusBadge status={food.status} />
            </div>
            <p className="text-body-sm text-ink-muted">
              {local.length
                ? local.map(name => `${name.name} (${LANGUAGE[name.language]})`).join(' · ')
                : 'No local names yet'}
            </p>
            <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-body-sm">
              <Meta icon={<Shapes />} label="Food group">
                {FOOD_GROUP_LABEL[food.foodGroup]}
              </Meta>
              <Meta icon={<Ruler />} label="Counted in">
                Counted in {food.baseUnit}
              </Meta>
              <Meta icon={<Clock />} label="Shelf life">
                {food.shelfLifeDays
                  ? `Keeps ${food.shelfLifeDays} day${food.shelfLifeDays === 1 ? '' : 's'}`
                  : 'Shelf life not set'}
              </Meta>
              <Meta icon={<CalendarRange />} label="Season">
                {seasonText(food.effectiveSeasonStatus, food.effectiveSeasonMonths)}
                {food.seasonStatus === 'FROM_SOURCE' && food.sourceFood ? (
                  <span className="text-ink-muted"> · as {food.sourceFood.name}</span>
                ) : null}
                {inSeason ? <span className="text-leaf-strong"> · in season now</span> : null}
              </Meta>
              <Meta icon={<LineChart />} label="Market profile">
                {profile === undefined
                  ? 'Market profile…'
                  : profile === null
                    ? 'No market profile'
                    : profile.status === 'CONFIRMED'
                      ? profile.forecastEligible
                        ? 'Forecast ready'
                        : 'Market profile approved'
                      : 'Market profile awaiting approval'}
              </Meta>
            </dl>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canManage ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-sm" aria-label="More actions">
                  <MoreHorizontal aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {food.status !== 'ACTIVE' ? (
                  <DropdownMenuItem
                    disabled={update.isPending}
                    onSelect={() =>
                      setStatus('ACTIVE', `${food.name} is active: plans can use it now`)
                    }
                  >
                    <Zap aria-hidden /> Make active
                  </DropdownMenuItem>
                ) : null}
                {food.status === 'RETIRED' ? (
                  <DropdownMenuItem
                    disabled={update.isPending}
                    onSelect={() => setStatus('CANDIDATE', `${food.name} is back as a candidate`)}
                  >
                    <RotateCcw aria-hidden /> Restore as candidate
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    disabled={update.isPending}
                    onSelect={() =>
                      setStatus('RETIRED', `${food.name} is retired: plans stop using it`)
                    }
                  >
                    <Archive aria-hidden /> Retire food
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          {can(PERMISSIONS.PRODUCTS.MANAGE) ? (
            <Button size="sm" asChild>
              <Link to={`${paths.newProduct}?foodId=${encodeURIComponent(food.id)}`} state={{food}}>
                <Plus aria-hidden /> Add product
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {gapsKnown && food.status !== 'RETIRED' && gaps.length > 0 ? (
        <div className="flex flex-col gap-3 border-t border-line px-5 py-3 sm:flex-row sm:items-center">
          <div className="flex shrink-0 items-center gap-3">
            <div
              role="progressbar"
              aria-label="Setup"
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.done}
              className="flex gap-1"
            >
              {Array.from({length: progress.total}, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    'h-1.5 w-6 rounded-pill',
                    i < progress.done ? 'bg-leaf' : 'bg-surface-sunken'
                  )}
                />
              ))}
            </div>
            <p className="text-body-sm font-semibold">
              {progress.done} of {progress.total} set up
            </p>
          </div>
          <ul className="flex flex-wrap gap-2 text-body-sm" aria-label="Still to do">
            {gaps.map(gap => {
              const meta = SETUP_GAP[gap];
              return (
                <li key={gap}>
                  <button
                    type="button"
                    onClick={() => onTab(meta.tab, meta.section)}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-flame-tint px-2.5 py-1 text-chip text-flame-strong transition-colors hover:bg-flame-tint/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {meta.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
