import { Link, useNavigate } from '@tanstack/react-router';
import { useState, type MouseEvent } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';
import type { ApiSavedReportSummary } from '@irene/api/services/saved-report';

import { RenameInPlace } from '@/features/reports/components/rename-in-place';

import { SavedReportActions } from './saved-report-actions';

const HEAD_CELL = 'px-5 py-3.5 text-left text-base leading-4.75 font-semibold text-foreground';
const BODY_CELL = 'px-5 py-4 align-middle text-base leading-4.75';

/* Clicks on these do their own thing rather than opening the row's report. */
const OWN_CLICK = 'a, button, input, [role="menu"]';

/** One report: its kind and name, when it last changed, and its ⋯ menu. A click anywhere else opens it. */
function ReportRow({ report }: Readonly<{ report: ApiSavedReportSummary }>) {
  const navigate = useNavigate();
  const [isRenaming, setIsRenaming] = useState(false);

  const openOnClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (isRenaming || event.defaultPrevented) {
      return;
    }

    if (event.target instanceof Element && event.target.closest(OWN_CLICK)) {
      return;
    }

    void navigate({
      to: '/dashboard/reports/saved/$savedReportId',
      params: { savedReportId: report.id },
    });
  };

  return (
    <tr
      className="
        cursor-pointer border-t border-divider-strong transition-colors
        hover:bg-neutral-100/60
      "
      onClick={openOnClick}
      data-test-saved-reports-row={report.id}
    >
      <td className={BODY_CELL}>
        <div className="flex min-w-0 items-center gap-3">
          {/* The report's kind at a glance: a chart, or a table only. */}
          <span
            aria-hidden="true"
            className="
              flex size-9 shrink-0 items-center justify-center rounded-sm border border-border
              bg-background text-neutral-700
            "
          >
            <AkIcon
              name={report.has_chart ? 'lucide:chart-column' : 'lucide:table-2'}
              className="size-4.5"
            />
          </span>

          {isRenaming ? (
            <RenameInPlace report={report} onDone={() => setIsRenaming(false)} />
          ) : (
            <Link
              to="/dashboard/reports/saved/$savedReportId"
              params={{ savedReportId: report.id }}
              title={report.name}
              className="
                group flex min-w-0 items-center gap-1.5 rounded-xs font-semibold text-foreground
                no-underline outline-none
                focus-visible:ring-2 focus-visible:ring-primary
              "
              data-test-saved-reports-name
            >
              <span className="truncate group-hover:underline">{report.name}</span>

              {report.pinned && (
                <>
                  <AkIcon
                    name="lucide:pin"
                    aria-hidden
                    className="size-3.5 shrink-0 text-foreground-muted"
                  />

                  <span className="sr-only">{akMT('reportModule.savedReports.pinned')}</span>
                </>
              )}
            </Link>
          )}
        </div>
      </td>

      <td
        className={cn(BODY_CELL, 'whitespace-nowrap text-foreground')}
        title={formatDateTime(report.updated_on, 'longDateTime')}
        data-test-saved-reports-updated
      >
        {formatDateTime(report.updated_on, 'weekdayDate')},{' '}
        <span className="text-foreground-muted">
          {formatDateTime(report.updated_on, 'longTime')}
        </span>
      </td>

      {/* The menu and the dialog it opens are drawn elsewhere, but their clicks would still reach the row. */}
      <td className={cn(BODY_CELL, 'py-3 text-right')} onClick={(event) => event.stopPropagation()}>
        <SavedReportActions report={report} onRename={() => setIsRenaming(true)} />
      </td>
    </tr>
  );
}

/**
 * The saved reports as a table: name, last updated and actions. A name is a
 * link to the report, and clicking anywhere else on its row opens it too.
 * Narrow screens scroll the table sideways rather than squeezing the names.
 *
 * @param props.reports - The reports to list, already searched and sorted.
 */
export function SavedReportsTable({ reports }: Readonly<{ reports: ApiSavedReportSummary[] }>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-160 table-fixed border-collapse" data-test-saved-reports-table>
        <caption className="sr-only">{akMT('reportModule.savedReports.title')}</caption>

        <thead>
          <tr className="bg-background-subtle">
            <th scope="col" className={cn(HEAD_CELL, 'w-9/20')}>
              {akMT('name')}
            </th>

            <th scope="col" className={cn(HEAD_CELL, 'w-7/20')}>
              {akMT('reportModule.savedReports.lastUpdated')}
            </th>

            <th scope="col" className={cn(HEAD_CELL, 'w-1/5 pr-6.75 text-right')}>
              {akMT('reportModule.savedReports.actionsHeader')}
            </th>
          </tr>
        </thead>

        <tbody>
          {reports.map((report) => (
            <ReportRow key={report.id} report={report} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
