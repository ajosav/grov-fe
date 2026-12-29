import {ArrowRight, ArrowUpRight, ChevronDown, ClipboardList, PiggyBank, Store} from 'lucide-react';
import {Link} from 'react-router';

import {useMe} from '@pikazz/hooks';
import {appConfig} from '@pikazz/models';
import {PageHeader} from '@pikazz/shared';
import {Card, EmptyState} from '@pikazz/ui';
import {Button, IconTile} from '@pikazz/ui';

import {HomeRefresh} from '../components/home/home-refresh';
import {paths} from '../paths';
import type {Route} from './+types/home';

export const meta: Route.MetaFunction = () => [{title: `Home · ${appConfig.brandName}`}];

const destinations = [
  {
    to: paths.shop,
    title: 'Shop food',
    detail: 'Find your everyday staples.',
    icon: Store,
    tone: 'flame',
  },
  {
    to: paths.orders,
    title: 'Your orders',
    detail: 'Check deliveries and receipts.',
    icon: ClipboardList,
    tone: 'sky',
  },
  {
    to: paths.savings,
    title: 'Food savings',
    detail: 'See your food balance.',
    icon: PiggyBank,
    tone: 'palm',
  },
] as const;

const mealIdeas = [
  {dish: 'Yam and egg sauce', ingredients: 'Yam, eggs, tomatoes, onions, fresh pepper and oil.'},
  {dish: 'Rice and beans', ingredients: 'Rice, brown beans, tomatoes, onions, pepper and oil.'},
  {
    dish: 'Plantain porridge',
    ingredients: 'Unripe plantain, palm oil, onions, leafy greens and pepper.',
  },
];

export default function Home() {
  const {data: me, refetch} = useMe();

  return (
    <HomeRefresh onRefresh={refetch}>
      <div className="grid min-w-0 gap-6">
        <section className="grid overflow-hidden rounded-lg bg-night text-on-night md:grid-cols-[1.1fr_1fr]">
          <div className="grid content-center justify-items-start gap-4 p-6 md:p-10">
            <p className="text-label text-on-night-muted [overflow-wrap:anywhere]">
              {me?.firstName ? `Welcome back, ${me.firstName}` : 'Welcome to your kitchen'}
            </p>
            <h1 className="max-w-sm text-display-xl">What’s cooking this week?</h1>
            <p className="max-w-sm text-body-lg text-on-night-muted">
              Plan around the people you feed, the food you love and your budget.
            </p>
            <Button asChild variant="secondary">
              <Link to={paths.plan}>
                Food plan <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
          <img
            draggable={false}
            src="/img/pepper-bowls.webp"
            alt=""
            className="h-36 w-full object-cover md:h-full md:max-h-96"
          />
        </section>

        <nav aria-label="Your kitchen" className="grid gap-3 lg:grid-cols-3">
          {destinations.map(({to, title, detail, icon: Icon, tone}) => (
            <Link
              key={to}
              to={to}
              className="flex min-w-0 items-center gap-3 rounded-md border border-line bg-surface p-4 hover:border-line-strong hover:bg-surface-sunken"
            >
              <IconTile icon={<Icon />} tone={tone} />
              <span className="grid flex-1 gap-1">
                <span className="text-title-sm">{title}</span>
                <span className="text-body text-ink-muted">{detail}</span>
              </span>
              <ArrowUpRight aria-hidden className="size-4 shrink-0" />
            </Link>
          ))}
        </nav>

        <section className="grid gap-4 rounded-lg bg-flame-tint p-6 md:grid-cols-[1fr_1.4fr] md:p-8">
          <div>
            <h2 className="text-title-lg">Meal ideas</h2>
            <p className="mt-2 text-body text-ink">Pick a dish to see what goes in the pot.</p>
          </div>
          <div className="divide-y divide-line rounded-md bg-surface px-4">
            {mealIdeas.map(({dish, ingredients}) => (
              <details key={dish} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-label">
                  {dish}
                  <ChevronDown aria-hidden className="size-4 shrink-0 group-open:rotate-180" />
                </summary>
                <p className="pb-4 text-body text-ink-muted">{ingredients}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </HomeRefresh>
  );
}
