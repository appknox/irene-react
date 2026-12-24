import { Link, useNavigate } from '@tanstack/react-router';
import { Fragment, useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiSavedReportSummary } from '@irene/api/services/saved-report';

import { RenameInPlace } from '@/features/reports/components/rename-in-place';

import { SavedReportActions } from './saved-report-actions';

/* Clicks on these do their own thing rather than opening the row's report. */
const OWN_CLICK = 'a, button, input, [role="menu"]';

const _reportColumn = createAkTableColumns<ApiSavedReportSummary>();

interface ReportNameProps {
  report: ApiSavedReportSummary;
  isRenaming: boolean;
  onRenamed: () => void;
}

/** A report's kind and name, linked to the report, or the field that renames it in place. */
function ReportName({ report, isRenaming, onRenamed }: Readonly<ReportNameProps>) {
  return (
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
        <RenameInPlace report={report} onDone={onRenamed} />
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
            <Fragment>
              <AkIcon
                name="lucide:pin"
                aria-hidden
                className="size-3.5 shrink-0 text-foreground-muted"
              />

              <span className="sr-only">{akMT('reportModule.savedReports.pinned')}</span>
            </Fragment>
          )}
        </Link>
      )}
    </div>
  );
}

/**
 * The table's columns: the name (or its rename field), when the report last changed, and its ⋯
 * menu, which opens the rename field in the report's row.
 */
const _reportColumns = (renamingId: number | null, setRenamingId: (id: number | null) => void) =>
  _reportColumn.columns([
    _reportColumn.display({
      id: 'name',
      header: () => akMT('name'),
      meta: { width: '45%' },
      cell: ({ row }) => (
        <ReportName
          report={row.original}
          isRenaming={renamingId === row.original.id}
          onRenamed={() => setRenamingId(null)}
        />
      ),
    }),

    _reportColumn.display({
      id: 'updated',
      header: () => akMT('reportModule.savedReports.lastUpdated'),
      meta: { width: '35%' },
      cell: ({ row }) => (
        <span
          className="whitespace-nowrap text-foreground"
          title={formatDateTime(row.original.updated_on, 'longDateTime')}
          data-test-saved-reports-updated
        >
          {formatDateTime(row.original.updated_on, 'weekdayDate')},{' '}
          <span className="text-foreground-muted">
            {formatDateTime(row.original.updated_on, 'longTime')}
          </span>
        </span>
      ),
    }),

    _reportColumn.display({
      id: 'actions',
      header: () => akMT('reportModule.savedReports.actionsHeader'),
      meta: { width: '20%', align: 'right' },
      cell: ({ row }) => (
        <SavedReportActions report={row.original} onRename={() => setRenamingId(row.original.id)} />
      ),
    }),
  ]);

/**
 * The saved reports as a table: name, last updated and actions. A name is a
 * link to the report, and clicking anywhere else on its row (or Enter on the
 * focused row) opens it too. Narrow screens scroll the table sideways rather
 * than squeezing the names.
 *
 * @param props.reports - The reports to list, already searched and sorted.
 */
export function SavedReportsTable({ reports }: Readonly<{ reports: ApiSavedReportSummary[] }>) {
  const navigate = useNavigate();
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const columns = useMemo(() => _reportColumns(renamingId, setRenamingId), [renamingId]);

  const openRow = (
    report: ApiSavedReportSummary,
    event: MouseEvent<HTMLTableRowElement> | KeyboardEvent<HTMLTableRowElement>
  ) => {
    const { target, currentTarget } = event;

    if (renamingId === report.id || event.defaultPrevented || !(target instanceof Element)) {
      return;
    }

    /* The menu and the dialog it opens are drawn elsewhere, but their clicks still reach the row. */
    if (!currentTarget.contains(target)) {
      return;
    }

    if (target !== currentTarget && target.closest(OWN_CLICK)) {
      return;
    }

    void navigate({
      to: '/dashboard/reports/saved/$savedReportId',
      params: { savedReportId: report.id },
    });
  };

  return (
    <AkTable
      variant="borderless"
      borderColor="dark"
      hoverable
      columns={columns}
      data={reports}
      caption={akMT('reportModule.savedReports.title')}
      getRowId={(report) => String(report.id)}
      onRowClick={openRow}
      className="
        min-w-160 text-base leading-4.75
        [&_tbody_td]:border-t [&_tbody_td]:px-5 [&_tbody_td]:py-4
        [&_td:last-child]:py-3
        [&_th]:font-semibold
        [&_th:last-child]:pr-6.75
        [&_thead_th]:bg-background-subtle [&_thead_th]:px-5 [&_thead_th]:py-3.5
      "
      data-test-saved-reports-table
    />
  );
}
