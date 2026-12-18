import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { RaspService, type ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSinkName } from '@/features/rasp/pages/integrations/utils';
import { raspIntegrationsKeys } from '@/features/rasp/queries/integrations';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

const sinkColumn = createAkTableColumns<ApiRaspIntegrationRow>();

/**
 * A sink's state as a chip: connected while active, paused after failing, and
 * any other state as the API spells it.
 *
 * @param props.state - The sink's state.
 */
function SinkState({ state }: Readonly<{ state: string }>) {
  if (state === 'active') {
    return <RaspStatusChip status="ok" label={akMT('rasp.integrations.sinks.state.active')} />;
  }

  if (state === 'paused') {
    return <RaspStatusChip status="warned" label={akMT('rasp.integrations.sinks.state.paused')} />;
  }

  return <RaspStatusChip status="off" label={state} />;
}

/** What a row's actions do, and whether the member may write. */
interface SinkActions {
  openId: string | null;
  canWrite: boolean;
  isBusy: boolean;
  onToggleLog: (id: string) => void;
  onResume: (sink: ApiRaspIntegrationRow) => void;
  onDelete: (sink: ApiRaspIntegrationRow) => void;
}

/**
 * Builds the sinks' columns around the actions a row offers.
 *
 * @param actions - The row actions and the member's standing.
 * @returns The columns.
 */
const sinkColumns = ({ openId, canWrite, isBusy, onToggleLog, onResume, onDelete }: SinkActions) =>
  sinkColumn.columns([
    sinkColumn.accessor('name', {
      header: () => akMT('rasp.integrations.sinks.columns.sink'),
      meta: { width: '24%' },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col" data-test-rasp-sink-name>
          <AkTypography tag="span" variant="body2" fontWeight="medium" breakWord>
            {raspSinkName(row.original)}
          </AkTypography>

          <AkTypography
            tag="span"
            variant="body2"
            color="textSecondary"
            className="font-mono break-all"
          >
            {row.original.url}
          </AkTypography>
        </div>
      ),
    }),

    sinkColumn.accessor('state', {
      header: () => akMT('rasp.integrations.sinks.columns.state'),
      meta: { width: '10%' },
      cell: ({ getValue }) => <SinkState state={getValue()} />,
    }),

    sinkColumn.accessor('lastAttemptAt', {
      header: () => akMT('rasp.integrations.sinks.columns.lastAttempt'),
      meta: { width: '14%' },
      cell: ({ getValue }) => {
        const at = getValue();

        return at ? (
          <RaspTimestamp iso={at} />
        ) : (
          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.integrations.sinks.never')}
          </AkTypography>
        );
      },
    }),

    sinkColumn.accessor('delivered', {
      header: () => akMT('rasp.integrations.sinks.columns.delivered'),
      meta: { width: '9%', align: 'right' },
      cell: ({ getValue }) => formatRaspCount(getValue()),
    }),

    sinkColumn.accessor('failures', {
      header: () => akMT('rasp.integrations.sinks.columns.failures'),
      meta: { width: '8%', align: 'right' },
      cell: ({ getValue }) => formatRaspCount(getValue()),
    }),

    sinkColumn.accessor('lastError', {
      header: () => akMT('rasp.integrations.sinks.columns.lastError'),
      meta: { width: '15%' },
      cell: ({ getValue }) => (
        <AkTypography
          tag="span"
          variant="body2"
          color={getValue() ? 'textPrimary' : 'textSecondary'}
          className="font-mono break-all"
        >
          {getValue() || akMT('rasp.integrations.sinks.noError')}
        </AkTypography>
      ),
    }),

    sinkColumn.display({
      id: 'actions',
      header: () => (
        <span className="sr-only">{akMT('rasp.integrations.sinks.columns.actions')}</span>
      ),
      meta: { width: '20%', align: 'right' },
      cell: ({ row }) => {
        const sink = row.original;
        const name = raspSinkName(sink);
        const isOpen = openId === sink.id;

        return (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {canWrite && sink.state === 'paused' && (
              <AkButton
                size="sm"
                disabled={isBusy}
                aria-label={akMT('rasp.integrations.sinks.resumeLabel', { name })}
                onClick={() => onResume(sink)}
                data-test-rasp-sink-resume
              >
                <AkIcon name="material-symbols:play-arrow" />
                {akMT('rasp.integrations.sinks.resume')}
              </AkButton>
            )}

            <AkButton
              size="sm"
              variant="outlined"
              color="neutral"
              aria-expanded={isOpen}
              aria-label={
                isOpen
                  ? akMT('rasp.integrations.sinks.closeLog')
                  : akMT('rasp.integrations.sinks.openLogLabel', { name })
              }
              onClick={() => onToggleLog(sink.id)}
              data-test-rasp-sink-log-toggle
            >
              {isOpen
                ? akMT('rasp.integrations.sinks.closeLog')
                : akMT('rasp.integrations.sinks.openLog')}
            </AkButton>

            {canWrite && (
              <AkIconButton
                aria-label={akMT('rasp.integrations.sinks.deleteLabel', { name })}
                title={akMT('rasp.integrations.sinks.deleteLabel', { name })}
                disabled={isBusy}
                onClick={() => onDelete(sink)}
                data-test-rasp-sink-delete
              >
                <AkIcon name="material-symbols:delete" className="size-5" />
              </AkIconButton>
            )}
          </div>
        );
      },
    }),
  ]);

/** Props for `RaspSinksTable`. */
interface RaspSinksTableProps {
  sinks: ApiRaspIntegrationRow[];
  openId: string | null;
  canWrite: boolean;
  onToggleLog: (id: string) => void;
}

/**
 * Every sink: its endpoint, state, last attempt, what it delivered and failed,
 * and its last error, with the actions a row offers.
 *
 * A paused sink can be resumed, which resets its failures; any sink's delivery
 * log opens below the table; a sink can be deleted, which discards the
 * deliveries still owed to it. Resuming and deleting are offered to a member
 * who may write integrations, and a refusal is said in a notification.
 *
 * @param props.sinks - The sinks.
 * @param props.openId - The sink whose delivery log is open, if any.
 * @param props.canWrite - Whether the member may resume and delete sinks.
 * @param props.onToggleLog - Opens a sink's delivery log, or closes it when open.
 */
export function RaspSinksTable({
  sinks,
  openId,
  canWrite,
  onToggleLog,
}: Readonly<RaspSinksTableProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: raspIntegrationsKeys.sinks(organizationId) });

  const resume = useMutation({
    mutationFn: (sink: ApiRaspIntegrationRow) =>
      RaspService.resumeIntegration(organizationId, sink.id),
    onSuccess: refresh,
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  const remove = useMutation({
    mutationFn: (sink: ApiRaspIntegrationRow) =>
      RaspService.deleteIntegration(organizationId, sink.id),
    onSuccess: refresh,
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  const isBusy = resume.isPending || remove.isPending;

  const columns = useMemo(
    () =>
      sinkColumns({
        openId,
        canWrite,
        isBusy,
        onToggleLog,
        onResume: resume.mutate,
        onDelete: remove.mutate,
      }),
    [openId, canWrite, isBusy, onToggleLog, resume.mutate, remove.mutate]
  );

  return (
    <AkTable
      columns={columns}
      data={sinks}
      caption={akMT('rasp.integrations.sinks.tableCaption')}
      getRowId={(sink) => sink.id}
      data-test-rasp-sinks-table
    />
  );
}
