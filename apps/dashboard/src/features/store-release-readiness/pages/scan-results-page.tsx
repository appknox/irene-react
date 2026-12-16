import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Fragment, useEffect } from 'react';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { akNotify } from '@irene/ui/notify';
import NotStartedTower from '@irene/ui/svgs/not-started-tower.svg?react';
import ScanFailed from '@irene/ui/svgs/store-release-readiness-scan-failed.svg?react';
import type { StoreReleaseReadinessScan } from '@irene/api/services/store-release-readiness';

import { AssessmentResults } from '@/features/store-release-readiness/components/assessment-results';
import { ScanDetails } from '@/features/store-release-readiness/components/scan-details';
import { ScanFileSummary } from '@/features/store-release-readiness/components/scan-file-summary';
import { ScanResultsSkeleton } from '@/features/store-release-readiness/components/scan-results-skeleton';
import { StatusPanel } from '@/features/store-release-readiness/components/status-panel';
import { scanOptions } from '@/features/store-release-readiness/queries/store-release-readiness';
import { toAssessmentRows } from '@/features/store-release-readiness/utils/assessment';
import type { ScanResultsSearch } from '@/features/store-release-readiness/schemas/scan-results-search';

const STATUS = ENUMS.STORE_RELEASE_SCAN_STATUS;

type ScanOutcomeProps = {
  scan: StoreReleaseReadinessScan;
  search: ScanResultsSearch;
  onSearchChange: (next: ScanResultsSearch) => void;
};

/**
 * What a scan that has not failed shows below its details: a panel while it
 * has not started or is still being assessed, and its checks once it has been.
 *
 * @param props.scan - The scan.
 * @param props.search - The outcome and categories the checks are narrowed to.
 * @param props.onSearchChange - Writes a changed outcome or category back to the address.
 */
function ScanOutcome({ scan, search, onSearchChange }: Readonly<ScanOutcomeProps>) {
  if (scan.status === STATUS.NOT_STARTED) {
    return (
      <StatusPanel
        heading={akMT('storeReleaseReadiness.scanNotStartedHeading')}
        description={akMT('storeReleaseReadiness.scanNotStartedDescription')}
        illustration={<NotStartedTower aria-hidden />}
      />
    );
  }

  if (scan.status === STATUS.IN_PROGRESS) {
    return (
      <StatusPanel
        transparentBackground
        heading={akMT('storeReleaseReadiness.assessmentInProgressHeading')}
        description={akMT('storeReleaseReadiness.assessmentInProgressDescription')}
        illustration={<NotStartedTower aria-hidden />}
      />
    );
  }

  return (
    <AssessmentResults
      scanId={String(scan.id)}
      rows={toAssessmentRows(scan.findings)}
      status={search.status}
      categories={search.categories}
      onStatusChange={(status) => onSearchChange({ ...search, status })}
      onCategoriesChange={(categories) => onSearchChange({ ...search, categories })}
    />
  );
}

type StoreReleaseReadinessScanResultsPageProps = {
  scanId: string;
  search: ScanResultsSearch;
  onSearchChange: (next: ScanResultsSearch) => void;
};

/**
 * One scan's results: the app it was run on, a summary of its checks, and the
 * checks themselves, narrowed by outcome and category through the URL.
 *
 * A failed scan shows only why it failed. A scan that cannot be read sends the
 * user back to the list with the reason. The scan and the search are handed in
 * rather than read off a route, since this app's own route and the embedded
 * screen each keep them in their own router.
 *
 * @param props.scanId - The scan the page shows.
 * @param props.search - The outcome and categories the checks are narrowed to.
 * @param props.onSearchChange - Writes a changed outcome or category back to the address.
 */
export function StoreReleaseReadinessScanResultsPage({
  scanId,
  search,
  onSearchChange,
}: Readonly<StoreReleaseReadinessScanResultsPageProps>) {
  const navigate = useNavigate();
  const scan = useQuery(scanOptions(scanId));

  /* A failed refetch of a scan already on screen leaves the user where they are. */
  const loadError = scan.data ? null : scan.error;

  useEffect(() => {
    if (loadError) {
      akNotify.error(getApiErrorMessage(loadError) ?? akMT('pleaseTryAgain'));
      void navigate({ to: '/dashboard/store-release-readiness', replace: true });
    }
  }, [loadError, navigate]);

  return (
    <div
      className="mx-auto flex w-full max-w-300 flex-col px-5.25 pt-3.5 pb-5.25"
      data-test-store-release-readiness-scan-results
    >
      <div className="mt-1.75 mb-5.25">
        <AkRouteBreadcrumbs />
      </div>

      {scan.isPending && <ScanResultsSkeleton />}

      {scan.data && (
        <div className="flex w-full flex-col gap-7">
          <ScanFileSummary scan={scan.data} />

          {scan.data.status === STATUS.FAILED ? (
            <StatusPanel
              heading={akMT('storeReleaseReadiness.scanFailedHeading')}
              description={akMT('storeReleaseReadiness.scanFailedDescription')}
              illustration={<ScanFailed aria-hidden />}
            />
          ) : (
            <Fragment>
              <ScanDetails scan={scan.data} />

              <ScanOutcome scan={scan.data} search={search} onSearchChange={onSearchChange} />
            </Fragment>
          )}
        </div>
      )}
    </div>
  );
}
