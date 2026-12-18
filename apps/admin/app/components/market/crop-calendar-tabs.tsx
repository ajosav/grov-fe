import {paths} from '../../paths';
import {SectionTabs} from '../common/page-frame';

/** The strip over the crop calendar, like the Foods strip: the guide and the review queue. */
export function CropCalendarTabs({reviewCount = 0}: {reviewCount?: number}) {
  return (
    <SectionTabs
      label="Crop calendar"
      tabs={[
        {to: paths.cropCalendar, label: 'Season guide', end: true},
        {
          to: paths.cropCalendarReview,
          label: reviewCount ? 'Review (' + reviewCount + ')' : 'Review',
        },
      ]}
    />
  );
}
