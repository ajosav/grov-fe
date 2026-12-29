import type {ReactNode} from 'react';

import {ArrowRight, ChartColumnBig, History, PackageSearch, ShoppingBasket} from 'lucide-react';
import {Link} from 'react-router';

import {appConfig, PERMISSIONS} from '@pikazz/models';
import {PageHeader, usePermissions} from '@pikazz/shared';

import {BusinessAnalytics} from '../components/analytics/business-analytics';
import {OrdersOverview} from '../components/analytics/orders-overview';
import {RevenueOverview} from '../components/analytics/revenue-overview';
import {ScopeControls} from '../components/common/scope-controls';
import {useReportScope} from '../components/common/use-report-scope';
import {InventoryHealthCard} from '../components/dashboard/inventory-health-card';
import type {AdminRouteHandle} from '../lib/access/route-access';
import {paths} from '../paths';
import type {Route} from './+types/analytics';

export const handle = {
  requires: {
    anyOf: [PERMISSIONS.ORDERS.READ, PERMISSIONS.PRODUCTS.READ, PERMISSIONS.STOCK.READ],
  },
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [
  {title: `Analytics and reports · ${appConfig.brandName} admin`},
];

interface Report {
  to: string;
  title: string;
  description: string;
  icon: ReactNode;
  allowed: boolean;
}

/**
 * Every figure the dashboard summarises, in full: sales, orders and revenue for one period and
 * location (set once at the top), stock health, and links to the detailed reports elsewhere.
 */
export default function Analytics() {
  const {can} = usePermissions();
  const scope = useReportScope();
  const canCatalogue = can(PERMISSIONS.PRODUCTS.READ);
  const canOrders = can(PERMISSIONS.ORDERS.READ);
  const canStock = can(PERMISSIONS.STOCK.READ);

  const jumps = [
    {id: 'analytics-sales-title', label: 'Sales', allowed: canCatalogue},
    {id: 'analytics-orders-title', label: 'Orders', allowed: canOrders},
    {id: 'analytics-revenue-title', label: 'Revenue', allowed: canOrders},
    {id: 'analytics-stock-title', label: 'Stock', allowed: canStock},
    {id: 'analytics-reports-title', label: 'More reports', allowed: true},
  ].filter(jump => jump.allowed);

  const reports: Report[] = [
    {
      to: paths.productAnalytics,
      title: 'Product analytics',
      description: 'Sales, profit and shopper engagement product by product.',
      icon: <ShoppingBasket />,
      allowed: canCatalogue,
    },
    {
      to: paths.stockMetrics,
      title: 'Stock metrics',
      description: 'Stock value, movement and what sells fastest at your store.',
      icon: <PackageSearch />,
      allowed: canStock,
    },
    {
      to: paths.stockMovements,
      title: 'Stock movements',
      description: 'Every receipt, sale, transfer and write-off, newest first.',
      icon: <ChartColumnBig />,
      allowed: canStock,
    },
    {
      to: paths.auditLogs,
      title: 'Audit logs',
      description: 'Who changed what across the admin, with exports.',
      icon: <History />,
      allowed: can(PERMISSIONS.AUDIT.LOGS_READ),
    },
  ];
  const visibleReports = reports.filter(report => report.allowed);

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10">
      <div className="grid gap-4">
        <PageHeader
          title="Analytics and reports"
          description="How sales, orders and stock are moving, against the previous period of the same length."
          actions={<ScopeControls scope={scope} />}
        />
        {jumps.length > 1 ? (
          <nav aria-label="On this page" className="-mt-4">
            <ul className="flex flex-wrap gap-2">
              {jumps.map(jump => (
                <li key={jump.id}>
                  <a
                    href={`#${jump.id}`}
                    className="inline-flex h-8 items-center rounded-pill border border-line bg-surface px-3 text-body-sm text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
                  >
                    {jump.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      {canCatalogue ? <BusinessAnalytics scope={scope} /> : null}
      {canOrders ? (
        <>
          <OrdersOverview scope={scope} />
          <RevenueOverview scope={scope} />
        </>
      ) : null}

      {canStock ? (
        <section aria-labelledby="analytics-stock-title" className="grid gap-4">
          <div className="grid gap-0.5">
            <h2 id="analytics-stock-title" className="scroll-mt-20 text-title-sm">
              Stock
            </h2>
            <p className="text-body-sm text-ink-muted">
              Right now, at the store you’re working in. Stock doesn’t follow the period above.
            </p>
          </div>
          <InventoryHealthCard detailed />
        </section>
      ) : null}

      {visibleReports.length > 0 ? (
        <section aria-labelledby="analytics-reports-title" className="grid gap-4">
          <h2 id="analytics-reports-title" className="scroll-mt-20 text-title-sm">
            More reports
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {visibleReports.map(report => (
              <li key={report.to}>
                <Link
                  to={report.to}
                  className="group grid h-full content-start gap-3 rounded-lg border border-line bg-surface p-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span
                    aria-hidden
                    className="flex size-9 items-center justify-center rounded-md bg-surface-sunken text-ink-muted [&_svg]:size-4"
                  >
                    {report.icon}
                  </span>
                  <span className="flex items-center gap-1.5 text-body font-semibold">
                    {report.title}
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="text-body-sm text-ink-muted">{report.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
