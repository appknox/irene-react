import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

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
    <div className="mx-auto flex max-w-115 flex-col items-center py-12 text-center" data-test-saved-reports-empty>
      <span
        aria-hidden="true"
        className="
          flex size-16 items-center justify-center rounded-full bg-neutral-200 text-neutral-600
        "
      >
        <AkIcon name="lucide:bookmark" className="size-7" />
      </span>

      <h2 className="m-0 mt-5 text-xl leading-6.5 font-bold text-foreground">
        {akMT('reportModule.savedReports.emptyTitle')}
      </h2>

      <p className="m-0 mt-2 text-base leading-5.5 text-neutral-700">{akMT('reportModule.savedReports.emptyBody')}</p>

      <div className="mt-4.5">
        <NewReportButton />
      </div>
    </div>
  );
}

/**
 * In place of the table when the search matches nothing, with a way back to every report.
 *
 * @param props.onClear - Empties the search field.
 */
export function NoMatch({ onClear }: Readonly<{ onClear: () => void }>) {
  return (
    <div
      className="flex flex-col items-center border-t border-divider-strong px-6 py-12 text-center"
      data-test-saved-reports-no-match
    >
      <span
        aria-hidden="true"
        className="
          flex size-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-700
        "
      >
        <AkIcon name="lucide:search" className="size-5" />
      </span>

      <p className="m-0 mt-3 text-base font-semibold text-foreground">{akMT('reportModule.savedReports.noMatchTitle')}</p>

      <p className="m-0 mt-1 text-base text-foreground-muted">{akMT('reportModule.savedReports.noMatchBody')}</p>

      <AkButton variant="outlined" color="neutral" size="sm" className="mt-3.5" onClick={onClear} data-test-saved-reports-clear>
        {akMT('reportModule.savedReports.clearSearch')}
      </AkButton>
    </div>
  );
}

/** In place of the list when it could not be read. */
export function LoadFailed() {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-12 text-center" role="alert" data-test-saved-reports-error>
      <p className="m-0 text-base font-semibold text-foreground">{akMT('reportModule.savedReports.loadFailedTitle')}</p>

      <p className="m-0 max-w-100 text-base text-foreground-muted">{akMT('reportModule.savedReports.loadFailedBody')}</p>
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
