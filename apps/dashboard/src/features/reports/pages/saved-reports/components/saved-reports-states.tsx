import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

import { ReportMessage } from '@/features/reports/components/report-view/report-message';

/**
 * The New report button, which leads to Generate Report: in the page header,
 * and again under the empty state.
 */
export function NewReportButton() {
  return (
    <AkButton asChild data-test-saved-reports-new>
      {/* asChild hands the button's look to the link, so the icon sits inside it. */}
      <Link to="/dashboard/reports/generate" className="gap-1.5">
        <AkIcon name="lucide:plus" aria-hidden className="size-4" />
        {akMT('reportModule.savedReports.newReport')}
      </Link>
    </AkButton>
  );
}

/** What stands in for the list before any report is saved: what saving does, and a way to start one. */
export function NoSavedReports() {
  return (
    <ReportMessage
      kind="empty"
      size="inline"
      className="py-12"
      title={akMT('reportModule.savedReports.emptyTitle')}
      body={akMT('reportModule.savedReports.emptyBody')}
      testId="data-test-saved-reports-empty"
    >
      <NewReportButton />
    </ReportMessage>
  );
}

/**
 * In place of the table when the search matches nothing, with a way back to every report.
 *
 * @param props.onClear - Empties the search field.
 */
export function NoMatch({ onClear }: Readonly<{ onClear: () => void }>) {
  return (
    <ReportMessage
      kind="noResults"
      size="inline"
      className="border-t border-divider-strong py-12"
      title={akMT('reportModule.savedReports.noMatchTitle')}
      body={akMT('reportModule.savedReports.noMatchBody')}
      testId="data-test-saved-reports-no-match"
    >
      <AkButton
        variant="outlined"
        color="neutral"
        size="sm"
        onClick={onClear}
        data-test-saved-reports-clear
      >
        {akMT('reportModule.savedReports.clearSearch')}
      </AkButton>
    </ReportMessage>
  );
}

/** In place of the list when it could not be read. */
export function LoadFailed() {
  return (
    <div role="alert">
      <ReportMessage
        size="inline"
        className="py-12"
        title={akMT('reportModule.savedReports.loadFailedTitle')}
        body={akMT('reportModule.savedReports.loadFailedBody')}
        testId="data-test-saved-reports-error"
      />
    </div>
  );
}

/** The table's shape while the list loads: the toolbar, the header and a few rows. */
export function ListLoading() {
  return (
    <div className="flex flex-col" aria-busy="true" data-test-saved-reports-loading>
      <div className="flex items-center justify-between gap-2.5 p-4">
        <AkSkeleton width="420px" height="40px" />

        <AkSkeleton width="180px" height="40px" />
      </div>

      <AkSkeleton height="47px" variant="rectangular" />

      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-3 border-t border-divider-strong px-5 py-4">
          <AkSkeleton width="36px" height="36px" />

          <AkSkeleton width="40%" height="16px" />
        </div>
      ))}
    </div>
  );
}
