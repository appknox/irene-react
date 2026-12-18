import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { RaspService, type ApiRaspReportRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsKeys } from '@/features/rasp/queries/integrations';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/**
 * Saves a file the browser holds under a name, as a download.
 *
 * @param file - The bytes.
 * @param name - The file name to save it as.
 */
function saveAs(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

const reportColumn = createAkTableColumns<ApiRaspReportRow>();

/** What a row's actions do, and whether the member may write. */
interface ReportActions {
  canWrite: boolean;
  renderingId: string | undefined;
  isDeleting: boolean;
  onRender: (report: ApiRaspReportRow) => void;
  onDelete: (report: ApiRaspReportRow) => void;
}

/**
 * Builds the reports' columns around the actions a row offers.
 *
 * @param actions - The row actions and the member's standing.
 * @returns The columns.
 */
const reportColumns = ({ canWrite, renderingId, isDeleting, onRender, onDelete }: ReportActions) =>
  reportColumn.columns([
    reportColumn.accessor('name', {
      header: () => akMT('rasp.integrations.reports.columns.name'),
      meta: { width: '22%' },
      cell: ({ getValue }) => (
        <AkTypography tag="span" variant="body2" fontWeight="medium" breakWord>
          {getValue()}
        </AkTypography>
      ),
    }),

    reportColumn.accessor('cadence', {
      header: () => akMT('rasp.integrations.reports.columns.cadence'),
      meta: { width: '11%' },
      cell: ({ getValue }) => <RaspTag label={getValue()} />,
    }),

    reportColumn.accessor('recipients', {
      header: () => akMT('rasp.integrations.reports.columns.recipients'),
      meta: { width: '24%' },
      cell: ({ getValue }) => (
        <span className="font-mono break-all">
          {getValue().join(', ') || akMT('rasp.common.none')}
        </span>
      ),
    }),

    reportColumn.accessor('format', {
      header: () => akMT('rasp.integrations.reports.columns.format'),
      meta: { width: '8%' },
      cell: ({ getValue }) => <span className="font-mono">{getValue()}</span>,
    }),

    reportColumn.accessor('lastSentAt', {
      header: () => akMT('rasp.integrations.reports.columns.lastSent'),
      meta: { width: '17%' },
      cell: ({ getValue }) => {
        const at = getValue();

        return at ? (
          <RaspTimestamp iso={at} />
        ) : (
          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.integrations.reports.never')}
          </AkTypography>
        );
      },
    }),

    reportColumn.display({
      id: 'actions',
      header: () => (
        <span className="sr-only">{akMT('rasp.integrations.reports.columns.actions')}</span>
      ),
      meta: { width: '18%', align: 'right' },
      cell: ({ row }) => {
        const report = row.original;

        return (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <AkButton
              size="sm"
              variant="outlined"
              color="neutral"
              loading={renderingId === report.id}
              aria-label={akMT('rasp.integrations.reports.renderLabel', { name: report.name })}
              onClick={() => onRender(report)}
              data-test-rasp-report-render
            >
              <AkIcon name="material-symbols:download" />
              {akMT('rasp.integrations.reports.render')}
            </AkButton>

            {canWrite && (
              <AkIconButton
                aria-label={akMT('rasp.integrations.reports.deleteLabel', { name: report.name })}
                title={akMT('rasp.integrations.reports.deleteLabel', { name: report.name })}
                disabled={isDeleting}
                onClick={() => onDelete(report)}
                data-test-rasp-report-delete
              >
                <AkIcon name="material-symbols:delete" className="size-5" />
              </AkIconButton>
            )}
          </div>
        );
      },
    }),
  ]);

/** Props for `RaspReportsTable`. */
interface RaspReportsTableProps {
  reports: ApiRaspReportRow[];
  canWrite: boolean;
}

/**
 * Every scheduled report: its cadence, recipients, format and last send, with
 * the actions a row offers.
 *
 * Rendering a report reads it through the authenticated client, since mycroft
 * takes the member's credential from a header a plain link cannot send, then
 * saves it as a file; rasp-api marks it sent, so the reports are read again.
 * Deleting is offered to a member who may write policy. A refusal is said in a
 * notification, its reason verbatim.
 *
 * @param props.reports - The reports.
 * @param props.canWrite - Whether the member may delete reports.
 */
export function RaspReportsTable({ reports, canWrite }: Readonly<RaspReportsTableProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: raspIntegrationsKeys.reports(organizationId) });

  const render = useMutation({
    mutationFn: (report: ApiRaspReportRow) => RaspService.renderReport(organizationId, report.id),
    onSuccess: (file, report) => {
      saveAs(file, `${report.name}.${report.format}`);
      refresh();
    },
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  const remove = useMutation({
    mutationFn: (report: ApiRaspReportRow) => RaspService.deleteReport(organizationId, report.id),
    onSuccess: refresh,
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  const renderingId = render.isPending ? render.variables.id : undefined;

  const columns = useMemo(
    () =>
      reportColumns({
        canWrite,
        renderingId,
        isDeleting: remove.isPending,
        onRender: render.mutate,
        onDelete: remove.mutate,
      }),
    [canWrite, renderingId, remove.isPending, render.mutate, remove.mutate]
  );

  return (
    <AkTable
      columns={columns}
      data={reports}
      caption={akMT('rasp.integrations.reports.tableCaption')}
      getRowId={(report) => report.id}
      data-test-rasp-reports-table
    />
  );
}
