import {Navigate} from 'react-router';

import {foodPath} from '../../paths';
import type {Route} from './+types/food-detail';

/** Foods used to sit under Meals. Old links land on the food's workspace. */
export default function LegacyFoodDetail({params}: Route.ComponentProps) {
  return <Navigate to={foodPath(params.foodId)} replace />;
}
