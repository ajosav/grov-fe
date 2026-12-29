import {appConfig} from '@pikazz/models';
import {RouteErrorContent} from '@pikazz/shared';
import {DesignSystemGallery} from '@pikazz/ui';

import type {Route} from './+types/design-system';

export const meta: Route.MetaFunction = () => [
  {title: `Design system · ${appConfig.brandName}`},
  {name: 'robots', content: 'noindex, nofollow'},
];

export default function DesignSystem() {
  return appConfig.showDesignSystem ? <DesignSystemGallery /> : <RouteErrorContent />;
}
