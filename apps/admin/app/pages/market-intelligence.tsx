import {appConfig, PERMISSIONS} from '@pikazz/models';
import {PageHeader} from '@pikazz/shared';

import {ScopeControls} from '../components/common/scope-controls';
import {useReportScope} from '../components/common/use-report-scope';
import {IntelligenceOverview} from '../components/intelligence/intelligence-overview';
import type {AdminRouteHandle} from '../lib/access/route-access';
import type {Route} from './+types/market-intelligence';

export const handle = {
  requires: {allOf: [PERMISSIONS.PRODUCTS.READ]},
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [
  {title: `Market intelligence · ${appConfig.brandName} admin`},
];

/** Season, stock cover, rule-based suggestions and (as sources connect) market prices and supply. */
export default function MarketIntelligence() {
  const scope = useReportScope();
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)]">
      <PageHeader
        title="Market intelligence"
        description="What the season, your stock and the market mean for what to buy and sell next."
        actions={<ScopeControls scope={scope} />}
      />
      <IntelligenceOverview scope={scope} />
    </div>
  );
}
