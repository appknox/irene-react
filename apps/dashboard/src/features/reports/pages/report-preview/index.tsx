import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

import { reportOptions } from '@/features/reports/queries/reports';
import { ReportMessage } from '@/features/reports/report-view/report-body';

import { GeneratedReport } from './generated-report';

const route = getRouteApi('/_authenticated/dashboard_/reports/preview/$reportId');

/**
 * A report Luna made in a conversation, opened in full.
 *
 * A report that is not the account's, or does not exist, is said not to be
 * available, as Luna answers 404 for both. Its rows are run live when the page
 * opens, so they are as of now.
 */
export function ReportPreviewPage() {
  const { reportId } = route.useParams();
  const report = useQuery(reportOptions(reportId));

  if (report.isPending) {
    return (
      <section className="flex flex-col gap-3 p-6" data-test-report-loading>
        <AkSkeleton width="320px" height="28px" />

        <AkSkeleton height="320px" />
      </section>
    );
  }

  if (report.isError) {
    return getApiErrorStatus(report.error) === HTTP_STATUS_CODES.NOT_FOUND ? (
      <ReportMessage
        title={akMT('reportModule.savedReports.notAvailableTitle')}
        body={akMT('reportModule.view.requestNotFound')}
      />
    ) : (
      <ReportMessage title={akMT('reportModule.failedToPreview')} body={akMT('pleaseTryAgain')} />
    );
  }

  return <GeneratedReport key={report.data.id} report={report.data} />;
}
