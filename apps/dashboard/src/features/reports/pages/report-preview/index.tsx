import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import { ReportMessage } from '@/features/reports/components/report-view/report-message';
import { ReportPageSkeleton } from '@/features/reports/components/report-view/report-skeleton';
import { reportOptions } from '@/features/reports/queries/reports';
import { getLunaErrorMessage } from '@/features/reports/utils/report-data';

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
    return <ReportPageSkeleton testId="data-test-report-loading" />;
  }

  if (report.isError) {
    return getApiErrorStatus(report.error) === HTTP_STATUS_CODES.NOT_FOUND ? (
      <ReportMessage
        kind="noResults"
        title={akMT('reportModule.savedReports.notAvailableTitle')}
        body={akMT('reportModule.view.requestNotFound')}
      />
    ) : (
      <ReportMessage
        title={akMT('reportModule.failedToPreview')}
        body={getLunaErrorMessage(report.error, akMT('pleaseTryAgain'))}
      />
    );
  }

  return <GeneratedReport key={report.data.id} report={report.data} />;
}
