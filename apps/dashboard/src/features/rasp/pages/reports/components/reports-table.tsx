import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import type { ApiRaspReportRow } from '@irene/api/services/rasp';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspTag } from '@/features/rasp/components/rasp-status-chip';

import { scheduleText } from '../utils';
import { ReportMenu } from './report-menu';

const column = createAkTableColumns<ApiRaspReportRow>();

/** A placeholder bar of one length. */
const bar = (width: string) => () => <AkSkeleton className="h-4" width={width} />;

/** The columns, the last of them only for a member who may change a report. */
const reportColumns = (canWrite: boolean, onEdit: (report: ApiRaspReportRow) => void) =>
  column.columns([
    column.accessor('name', {
      header: () => akMT('rasp.reports.columns.report'),
      meta: { width: '28%', placeholder: bar('60%') },
      cell: ({ row: { original: report } }) => (
        <AkRouterLink
          to="/dashboard/rasp/reports/$reportId"
          params={{ reportId: report.id }}
          className="block truncate font-semibold"
          title={report.name}
          data-test-rasp-report-link
        >
          {report.name}
        </AkRouterLink>
      ),
    }),

    column.accessor('appIds', {
      header: () => akMT('rasp.reports.columns.apps'),
      meta: { width: '20%', placeholder: bar('50%') },
      cell: ({ getValue }) => <ReportApps appIds={getValue()} />,
    }),

    column.display({
      id: 'schedule',
      header: () => akMT('rasp.reports.columns.schedule'),
      meta: { width: '24%', placeholder: bar('70%') },
      cell: ({ row: { original: report } }) => (
        <span className="flex flex-wrap items-center gap-2">
          {scheduleText(report)}
          {report.paused && <RaspTag label={akMT('rasp.reports.paused')} />}
        </span>
      ),
    }),

    column.accessor('recipients', {
      header: () => akMT('rasp.reports.columns.recipients'),
      meta: { width: '20%', placeholder: bar('75%') },
      cell: ({ getValue }) => <ReportRecipients recipients={getValue()} />,
    }),

    ...(canWrite
      ? [
          column.display({
            id: 'actions',
            header: () => akMT('rasp.reports.columns.actions'),
            meta: {
              width: '8%',
              placeholder: () => <AkSkeleton variant="circular" className="size-6" />,
            },
            cell: ({ row: { original: report } }) => (
              <ReportMenu report={report} onEdit={() => onEdit(report)} />
            ),
          }),
        ]
      : []),
  ]);

/** The apps a report covers: all, the one, or how many with their names on hover. */
export function ReportApps({ appIds }: Readonly<{ appIds: string[] }>) {
  if (appIds.length === 0) {
    return akMT('rasp.reports.allApps');
  }

  return (
    <span className="block truncate" title={appIds.join(', ')}>
      {appIds.length === 1 ? appIds[0] : akMT('rasp.reports.severalApps', { count: appIds.length })}
    </span>
  );
}

/** The first address, and how many more, with all of them on hover and on focus. */
export function ReportRecipients({ recipients }: Readonly<{ recipients: string[] }>) {
  const [first, ...others] = recipients;

  if (others.length === 0) {
    return (
      <span className="block truncate" title={first}>
        {first ?? akMT('rasp.common.none')}
      </span>
    );
  }

  return (
    <AkTooltip title={recipients.join(', ')}>
      <button
        type="button"
        aria-label={recipients.join(', ')}
        className="flex max-w-full cursor-default gap-1.5"
      >
        <span className="truncate">{first}</span>

        <span>{akMT('rasp.reports.more', { count: others.length })}</span>
      </button>
    </AkTooltip>
  );
}

/** The list before it has arrived: its headings over three placeholder rows. */
export function ReportsTableSkeleton({ canWrite }: Readonly<{ canWrite: boolean }>) {
  const columns = useMemo(() => reportColumns(canWrite, () => undefined), [canWrite]);

  return (
    <div role="status">
      <span className="sr-only">{akMT('rasp.reports.loading')}</span>

      <TableSkeleton
        columns={columns}
        caption={akMT('rasp.reports.tableCaption')}
        rows={3}
        className="min-w-240"
      />
    </div>
  );
}

/** Props for `ReportsTable`. */
interface ReportsTableProps {
  reports: ApiRaspReportRow[];
  canWrite: boolean;
  onEdit: (report: ApiRaspReportRow) => void;
}

/**
 * Every report: its apps, its schedule and its recipients.
 *
 * @param props.reports - The reports.
 * @param props.canWrite - Whether the member may change them.
 * @param props.onEdit - Called with the report to edit.
 */
export function ReportsTable({ reports, canWrite, onEdit }: Readonly<ReportsTableProps>) {
  const columns = useMemo(() => reportColumns(canWrite, onEdit), [canWrite, onEdit]);

  return (
    <AkTable
      columns={columns}
      data={reports}
      caption={akMT('rasp.reports.tableCaption')}
      getRowId={(report) => report.id}
      className="min-w-240"
      data-test-rasp-reports-table
    />
  );
}
