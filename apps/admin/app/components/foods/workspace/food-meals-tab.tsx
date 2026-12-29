import {CookingPot} from 'lucide-react';

import type {FoodDetail} from '@pikazz/models';
import {Badge, EmptyState} from '@pikazz/ui';

import {foodLabel} from '../food-fields';

const TONE: Record<string, 'leaf' | 'neutral' | 'palm'> = {
  PUBLISHED: 'leaf',
  DRAFT: 'palm',
  RETIRED: 'neutral',
};

/** Meals whose ingredient lines use this food. Changes to the food reach every one of them. */
export function FoodMealsTab({food}: {food: FoodDetail}) {
  if (food.mealsUsing.length === 0) {
    return (
      <div className="rounded-lg border border-line bg-surface p-4">
        <EmptyState
          icon={<CookingPot />}
          title="No meals use this food"
          description="When a meal lists it as an ingredient, it shows here. Meal ideas carry no prices; the food’s products are what get bought."
        />
      </div>
    );
  }
  return (
    <section
      aria-labelledby="food-meals"
      className="min-w-0 overflow-clip rounded-lg border border-line bg-surface"
    >
      <header className="grid gap-0.5 px-4 pt-4 pb-3">
        <h2 id="food-meals" className="text-body font-semibold">
          {food.mealsUsing.length} meal{food.mealsUsing.length === 1 ? '' : 's'} use{' '}
          {food.name.toLowerCase()}
        </h2>
        <p className="text-body-sm text-ink-muted">
          Retiring the food or changing its unit affects every one of them.
        </p>
      </header>
      <ul className="divide-y divide-line border-t border-line">
        {food.mealsUsing.map(meal => (
          <li key={meal.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="font-semibold">{meal.name}</span>
            <Badge tone={TONE[meal.status] ?? 'neutral'}>{foodLabel(meal.status)}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
