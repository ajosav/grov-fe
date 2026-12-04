import {Navigate, useLocation} from 'react-router';

import {paths} from '../../paths';

/** Foods used to sit under Meals. Old links and bookmarks land on the Foods section. */
export default function LegacyFoods() {
  const {search} = useLocation();
  return <Navigate to={`${paths.foods}${search}`} replace />;
}
