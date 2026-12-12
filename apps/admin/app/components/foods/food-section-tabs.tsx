import {paths} from '../../paths';
import {SectionTabs} from '../common/page-frame';

/** The strip over the Foods pages: the portfolio and the setup work list. */
export function FoodSectionTabs() {
  return (
    <SectionTabs
      label="Foods"
      tabs={[
        {to: paths.foods, label: 'All foods', end: true},
        {to: paths.foodSetup, label: 'Setup gaps'},
      ]}
    />
  );
}
