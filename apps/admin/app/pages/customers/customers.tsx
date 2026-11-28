import {appConfig, PERMISSIONS} from '@grov/models';

import {ComingSoon} from '../../components/common/coming-soon';
import type {AdminRouteHandle} from '../../lib/access/route-access';
import type {Route} from './+types/customers';

export const handle = {
  requires: {allOf: [PERMISSIONS.ORDERS.READ]},
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [{title: `Customers · ${appConfig.brandName} admin`}];

export default function Customers() {
  return (
    <ComingSoon
      title="Customers"
      description="Who shops with us, what they order and how often."
    />
  );
}
