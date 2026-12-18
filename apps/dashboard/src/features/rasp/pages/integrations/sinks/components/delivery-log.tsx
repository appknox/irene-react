import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspDeliveryRow, ApiRaspIntegrationRow } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip, type RaspStatus } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSinkName } from '@/features/rasp/pages/integrations/utils';
import { raspDeliveriesOptions } from '@/features/rasp/queries/integrations';
import { formatRaspCount } from '@/features/rasp/utils/format';

/** The states the outbox knows, in the order the log lists them. */
const DELIVERY_STATES = ['pending', 'delivered', 'dead', 'dropped'] as const;

type DeliveryState = (typeof DELIVERY_STATES)[number];

/**
 * What each delivery state means: delivered is the receiver's confirmation,
 * pending the buffer at work, dead and dropped the deliveries that will not arrive.
 */
const DELIVERY_STATUS: Record<DeliveryState, RaspStatus> = {
  pending: 'warned',
  delivered: 'ok',
  dead: 'blocked',
  dropped: 'closed',
};

/**
 * The error a delivery is shown with: the sanitized class the server derived,
 * or why there is none; never a guess.
 *
 * @param delivery - The delivery.
 * @returns The class, or a line saying none was recorded.
 */
function errorText(delivery: ApiRaspDeliveryRow) {
  if (delivery.lastErrorClass) {
    return delivery.lastErrorClass;
  }

  return delivery.state === 'pending'
    ? akMT('rasp.integrations.log.noAttemptYet')
    : akMT('rasp.integrations.log.noneRecorded');
}

const deliveryColumn = createAkTableColumns<ApiRaspDeliveryRow>();

const DELIVERY_COLUMNS = deliveryColumn.columns([
  deliveryColumn.accessor('state', {
    header: () => akMT('rasp.integrations.log.columns.state'),
    meta: { width: '30%' },
    cell: ({ getValue }) => (
      <div className="flex flex-col items-start gap-1">
        <RaspStatusChip status={DELIVERY_STATUS[getValue()]} label={getValue()} />

        <AkTypography tag="span" variant="body2" color="textSecondary">
          {akMT(`rasp.integrations.log.hints.${getValue()}`)}
        </AkTypography>
      </div>
    ),
  }),

  deliveryColumn.accessor('eventId', {
    header: () => akMT('rasp.integrations.log.columns.event'),
    meta: { width: '18%' },
    cell: ({ getValue }) => <span className="font-mono break-all">{getValue()}</span>,
  }),

  deliveryColumn.accessor('attempts', {
    header: () => akMT('rasp.integrations.log.columns.attempts'),
    meta: { width: '8%' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),

  deliveryColumn.display({
    id: 'errorClass',
    header: () => akMT('rasp.integrations.log.columns.errorClass'),
    meta: { width: '14%' },
    cell: ({ row }) => <span className="font-mono break-all">{errorText(row.original)}</span>,
  }),

  deliveryColumn.accessor('nextAttemptAt', {
    header: () => akMT('rasp.integrations.log.columns.nextAttempt'),
    meta: { width: '15%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
  }),

  deliveryColumn.accessor('deliveredAt', {
    header: () => akMT('rasp.integrations.log.columns.deliveredAt'),
    meta: { width: '15%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
  }),
]);

/** Props for `RaspDeliveryLog`. */
interface RaspDeliveryLogProps {
  sink: ApiRaspIntegrationRow;
  onClose: () => void;
}

/**
 * One sink's delivery log: its outbox, narrowed to a state, with the count in
 * each of the four states, zero included, so the counts reconcile to the rows.
 *
 * It shows the first page, newest first, and is read again every 10 seconds.
 * The raw receiver body never reaches it; only the sanitized error class does.
 *
 * @param props.sink - The sink whose log it is.
 * @param props.onClose - Closes the log.
 */
export function RaspDeliveryLog({ sink, onClose }: Readonly<RaspDeliveryLogProps>) {
  const organizationId = useRaspOrganizationId();
  const [state, setState] = useState('');
  const log = useQuery(raspDeliveriesOptions(organizationId, sink.id, state));
  const name = raspSinkName(sink);
  const rows = log.data?.items ?? [];

  return (
    <RaspPanel
      title={akMT('rasp.integrations.log.title', { name })}
      note={akMT('rasp.integrations.log.note')}
      actions={
        <AkButton size="sm" variant="outlined" color="neutral" onClick={onClose}>
          {akMT('rasp.integrations.sinks.closeLog')}
        </AkButton>
      }
    >
      <div data-test-rasp-delivery-log>
        <div className="flex flex-wrap items-center gap-4 px-4 py-3">
          <div
            role="group"
            aria-label={akMT('rasp.integrations.log.filterLabel')}
            className="flex flex-wrap gap-2"
          >
            {['', ...DELIVERY_STATES].map((option) => (
              <AkButton
                key={option || 'all'}
                size="sm"
                variant={state === option ? 'filled' : 'outlined'}
                color="neutral"
                aria-pressed={state === option}
                onClick={() => setState(option)}
                data-test-rasp-delivery-filter={option || 'all'}
              >
                {option || akMT('rasp.integrations.log.all')}
              </AkButton>
            ))}
          </div>

          {log.data && (
            <div className="flex flex-wrap gap-2" data-test-rasp-delivery-counts>
              {DELIVERY_STATES.map((option) => (
                <RaspStatusChip
                  key={option}
                  status={DELIVERY_STATUS[option]}
                  label={akMT('rasp.integrations.log.count', {
                    state: option,
                    count: formatRaspCount(log.data.counts[option]),
                  })}
                />
              ))}
            </div>
          )}
        </div>

        {log.isPending && <RaspLoadingState />}

        {log.isError && <RaspErrorState error={log.error} onRetry={() => void log.refetch()} />}

        {log.isSuccess && (
          <AkTable
            columns={DELIVERY_COLUMNS}
            data={rows}
            caption={akMT('rasp.integrations.log.tableCaption', { name })}
            getRowId={(delivery) => delivery.id}
            emptyState={
              <RaspEmptyState
                title={akMT('rasp.integrations.log.emptyTitle')}
                hint={akMT('rasp.integrations.log.emptyHint')}
              />
            }
          />
        )}

        <RaspPanelBody>
          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.integrations.log.footnote')}
          </AkTypography>
        </RaspPanelBody>
      </div>
    </RaspPanel>
  );
}
