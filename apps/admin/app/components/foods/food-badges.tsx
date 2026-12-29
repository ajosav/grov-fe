import type {ComponentType} from 'react';

import {
  Apple,
  Bean,
  Beef,
  Candy,
  Carrot,
  Check,
  CupSoda,
  Droplet,
  Egg,
  Fish,
  LeafyGreen,
  Milk,
  Nut,
  Package,
  Salad,
  Sprout,
  Wheat,
} from 'lucide-react';
import {Link} from 'react-router';

import type {FoodGroup, FoodSetupGap, FoodStatus} from '@pikazz/models';
import {Badge, cn, Tooltip} from '@pikazz/ui';

import {FOOD_GROUP_LABEL, FOOD_STATUS, SETUP_GAP} from '../../lib/foods/food-labels';
import {foodPath} from '../../paths';

const GROUP_ICON: Record<FoodGroup, ComponentType<{className?: string}>> = {
  GRAIN: Wheat,
  TUBER_ROOT: Carrot,
  LEGUME: Bean,
  VEGETABLE: Salad,
  LEAFY_GREEN: LeafyGreen,
  FRUIT: Apple,
  MEAT: Beef,
  FISH_SEAFOOD: Fish,
  EGG: Egg,
  DAIRY: Milk,
  OIL_FAT: Droplet,
  SEED_NUT: Nut,
  SPICE_SEASONING: Sprout,
  SUGAR_SWEET: Candy,
  BEVERAGE: CupSoda,
  OTHER: Package,
};

/** A quiet square with the food group's mark: foods have no photos, so the group leads. */
export function FoodGlyph({group, className}: {group: FoodGroup; className?: string}) {
  const Icon = GROUP_ICON[group];
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken text-ink-muted',
        className
      )}
    >
      <Icon aria-hidden className="size-1/2" />
      <span className="sr-only">{FOOD_GROUP_LABEL[group]}</span>
    </span>
  );
}

export function FoodStatusBadge({status}: {status: FoodStatus}) {
  const {label, tone, hint} = FOOD_STATUS[status];
  return (
    <Tooltip content={hint}>
      <Badge tone={tone} tabIndex={0} className="cursor-help">
        {label}
      </Badge>
    </Tooltip>
  );
}

export interface SetupGapsProps {
  foodId: string;
  gaps: readonly FoodSetupGap[];
  /** Retired foods need nothing, so "Ready" would mislead. */
  retired?: boolean;
}

/**
 * What a food still needs, as short chips that open the place to fix each one. A food with
 * nothing missing reads "Ready".
 */
export function SetupGaps({foodId, gaps, retired}: SetupGapsProps) {
  if (retired) return <span className="text-body-sm text-ink-muted">—</span>;
  if (!gaps.length) {
    return (
      <span className="inline-flex items-center gap-1 text-body-sm text-leaf-strong">
        <Check aria-hidden className="size-4" /> Ready
      </span>
    );
  }
  return (
    <ul className="flex flex-wrap gap-1" aria-label={`${gaps.length} to set up`}>
      {gaps.map(gap => {
        const meta = SETUP_GAP[gap];
        return (
          <li key={gap}>
            <Tooltip content={`${meta.label}. ${meta.why}`}>
              <Link
                to={`${foodPath(foodId, meta.tab)}${meta.section ? `&section=${meta.section}` : ''}`}
                className="inline-flex items-center rounded-pill border border-line px-2 py-0.5 text-chip text-ink-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                {meta.short}
              </Link>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
}
