import {appConfig, PERMISSIONS} from '@grov/models';

import {CropCalendarPage} from '../../components/market/crop-calendar-page';
import type {AdminRouteHandle} from '../../lib/access/route-access';

export const handle = {
  requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]},
  fullBleed: true,
} satisfies AdminRouteHandle;
export const meta = () => [{title: 'Crop calendar review · ' + appConfig.brandName + ' admin'}];

export default function CropCalendarReview() {
  return <CropCalendarPage view="review" />;
}
