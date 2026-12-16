import {
  summaryProgressSegments,
  type SummaryProgressCounts,
} from '@/features/store-release-readiness/utils/scan';

import { akMT } from '@irene/translations/intl';
import { AkProgressBar } from '@irene/ui/ak-progress-bar';

/**
 * A scan's checks as one bar split into failed, passed and untested, striped
 * where results are still to come.
 *
 * @param props.failed - Checks that failed.
 * @param props.passed - Checks that passed.
 * @param props.untested - Checks that were not run.
 * @param props.isLoading - Whether the scan is still running.
 */
export function SummaryProgressBar(props: Readonly<SummaryProgressCounts>) {
  return (
    <div className="w-full" data-test-store-release-readiness-summary-progress-bar>
      <AkProgressBar
        segments={summaryProgressSegments(props)}
        label={akMT('storeReleaseReadiness.summarySectionHeading')}
        className="h-4.25"
      />
    </div>
  );
}
