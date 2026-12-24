import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

import { ReportMessage } from '@/features/reports/components/report-view/report-message';
import { ReportPageSkeleton } from '@/features/reports/components/report-view/report-skeleton';
import { RequireCapability } from '@/features/reports/components/require-capability';
import { savedReportOptions } from '@/features/reports/queries/saved-reports';

import { SavedReportView } from './components/saved-report-view';

const route = getRouteApi('/_authenticated/dashboard_/reports/saved/$savedReportId');

/**
 * One saved report: its name (renamable), the question it answers, Download,
 * the charts and a page of the rows in the saved columns.
 *
 * A report that is gone, or was never the account's, reads as not available,
 * with the way back to the list. An organization whose mode cannot save is sent
 * to Generate Report.
 */
export function SavedReportPage() {
  return (
    <RequireCapability capability="save">
      <SavedReportContent />
    </RequireCapability>
  );
}

/** The saved report itself, read once the account is known to be able to save. */
function SavedReportContent() {
  const { savedReportId } = route.useParams();
  const report = useQuery(savedReportOptions(savedReportId));

  if (report.isPending) {
    return (
      <ReportPageSkeleton
        parent={{ label: akMT('reportModule.savedReports.title'), to: '/dashboard/reports/saved' }}
        testId="data-test-saved-report-loading"
      />
    );
  }

  if (report.isError) {
    return (
      <_ReportUnavailable
        notFound={getApiErrorStatus(report.error) === HTTP_STATUS_CODES.NOT_FOUND}
      />
    );
  }

  return <SavedReportView key={report.data.id} report={report.data} />;
}

/**
 * What stands in for a report that is gone, never was the account's, or could
 * not be read: the report error screen, with a way to a new report.
 */
function _ReportUnavailable({ notFound }: Readonly<{ notFound: boolean }>) {
  return (
    <ReportMessage
      kind={notFound ? 'noResults' : 'error'}
      title={
        notFound
          ? akMT('reportModule.savedReports.notAvailableTitle')
          : akMT('reportModule.failedToPreview')
      }
      body={notFound ? akMT('reportModule.savedReports.notAvailableBody') : akMT('pleaseTryAgain')}
      testId="data-test-saved-report-unavailable"
    >
      <AkButton asChild variant="outlined">
        <Link to="/dashboard/reports/generate">{akMT('reportModule.view.generateAReport')}</Link>
      </AkButton>
    </ReportMessage>
  );
}
