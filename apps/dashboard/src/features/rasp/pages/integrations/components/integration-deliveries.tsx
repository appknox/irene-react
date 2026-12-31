import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import {
  RASP_DELIVERY_STATUSES,
  RaspService,
  type ApiRaspDeliveriesRow,
  type ApiRaspDeliveryRow,
  type ApiRaspIntegrationRow,
  type RaspDeliveryStatus,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { akNotify } from '@irene/ui/notify';

import {
  CutText,
  DetailsButton,
  DetailsPlaceholder,
  PillPlaceholder,
} from '@/features/rasp/pages/threats/components/table-cells';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { Choice } from '@/features/rasp/pages/reports/components/choice';
import { formatThreatTime, raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { raspDeliveriesOptions, raspIntegrationsKey } from '@/features/rasp/queries/integrations';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { RASP_DELIVERIES_PAGE_SIZES } from '../search';
import { useIntegrationSearch } from '../use-integration-search';
import { DELIVERY_CHIP, deliveryStatus } from '../utils';
import { DeliveryPanel } from './delivery-panel';

/** The filter's choice of every status. */
const ALL = 'all';

/** The deepest row rasp-api turns to. Failed events past it are still sent again. */
const DEEPEST = 10_000;

const column = createAkTableColumns<ApiRaspDeliveryRow>();

/** A placeholder bar of one length. */
const bar = (width: string) => () => <AkSkeleton className="h-4" width={width} />;

/** The columns; a row's last cell opens it. */
const deliveryColumns = (onOpen: (id: string) => void) =>
  column.columns([
    column.accessor('createdAt', {
      header: () => akMT('rasp.integrations.deliveries.columns.time'),
      meta: { width: '20%', placeholder: bar('70%') },
      cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
    }),

    column.accessor('detection', {
      header: () => akMT('rasp.integrations.deliveries.columns.event'),
      meta: { width: '24%', placeholder: bar('60%') },
      cell: ({ getValue }) => <CutText text={raspDetectionName(getValue())} />,
    }),

    column.accessor('appId', {
      header: () => akMT('rasp.integrations.deliveries.columns.app'),
      meta: { width: '24%', placeholder: bar('65%') },
      cell: ({ getValue }) => <CutText text={getValue()} />,
    }),

    column.accessor('attempts', {
      header: () => akMT('rasp.integrations.deliveries.columns.attempts'),
      meta: { width: '10%', placeholder: bar('30%') },
      cell: ({ getValue }) => formatRaspCount(getValue()),
    }),

    column.accessor('state', {
      header: () => akMT('rasp.integrations.deliveries.columns.status'),
      meta: { width: '14%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => {
        const status = deliveryStatus(getValue());

        return (
          <RaspStatusChip
            status={DELIVERY_CHIP[status]}
            label={akMT(`rasp.integrations.deliveries.statuses.${status}`)}
          />
        );
      },
    }),

    column.display({
      id: 'details',
      header: () => (
        <span className="sr-only">{akMT('rasp.integrations.deliveries.columns.details')}</span>
      ),
      meta: { width: '8%', align: 'right', placeholder: DetailsPlaceholder },
      cell: ({ row: { original: delivery } }) => (
        <DetailsButton
          label={akMT('rasp.integrations.deliveries.open', {
            event: raspDetectionName(delivery.detection),
            time: formatThreatTime(delivery.createdAt),
          })}
          onClick={() => onOpen(delivery.id)}
        />
      ),
    }),
  ]);

/** How many deliveries have a status; every one without it. */
function countOf(
  { delivered, pending, dead, dropped }: ApiRaspDeliveriesRow['counts'],
  status?: RaspDeliveryStatus
) {
  const counts = { delivered, waiting: pending, failed: dead + dropped };

  return status ? counts[status] : counts.delivered + counts.waiting + counts.failed;
}

/** Sends every failed event again, however many pages they fill. */
function ResendFailed({
  integrationId,
  count,
}: Readonly<{ integrationId: string; count: number }>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  const resend = useMutation({
    mutationFn: () => RaspService.resendFailedDeliveries(organizationId, integrationId),
    onSuccess: (answer) => {
      akNotify.success(akMT('rasp.integrations.done.resentAll', { count: answer.count }));

      return queryClient.invalidateQueries({ queryKey: raspIntegrationsKey(organizationId) });
    },
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  return (
    <AkButton
      variant="outlined"
      color="neutral"
      loading={resend.isPending}
      onClick={() => resend.mutate()}
      data-test-rasp-resend-failed
    >
      {akMT('rasp.integrations.deliveries.resendAll', { count })}
    </AkButton>
  );
}

/** Props for `IntegrationDeliveries`. */
interface IntegrationDeliveriesProps {
  integration: ApiRaspIntegrationRow;
  canWrite: boolean;
}

/**
 * An integration's deliveries, newest first, narrowed to a status and a page
 * at a time. Each opens in a panel, and failed ones can be sent again.
 *
 * @param props.integration - The integration.
 * @param props.canWrite - Whether the member may send events again.
 */
export function IntegrationDeliveries({
  integration,
  canWrite,
}: Readonly<IntegrationDeliveriesProps>) {
  const { search, change } = useIntegrationSearch();
  const { status, limit = RASP_DELIVERIES_PAGE_SIZES[0], offset = 0 } = search;
  const [openId, setOpenId] = useState<string>();
  const columns = useMemo(() => deliveryColumns(setOpenId), []);

  const deliveries = useQuery(
    raspDeliveriesOptions(useRaspOrganizationId(), integration.id, { status, limit, offset })
  );

  const { data } = deliveries;
  const failed = data ? countOf(data.counts, 'failed') : 0;
  const caption = akMT('rasp.integrations.deliveries.caption');

  const turnPage = (page: { limit: number; offset: number }) => change({ ...search, ...page });

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-3">
        <div className="w-48">
          <Choice
            label={akMT('rasp.integrations.deliveries.status')}
            value={status ?? ALL}
            options={[
              { value: ALL, label: akMT('rasp.integrations.deliveries.all') },
              ...RASP_DELIVERY_STATUSES.map((option) => ({
                value: option,
                label: akMT(`rasp.integrations.deliveries.statuses.${option}`),
              })),
            ]}
            onChange={(value) =>
              change({
                ...search,
                status: RASP_DELIVERY_STATUSES.find((option) => option === value),
                offset: undefined,
              })
            }
          />
        </div>

        {canWrite && failed > 0 && integration.status !== 'paused' && (
          <ResendFailed integrationId={integration.id} count={failed} />
        )}
      </div>

      {deliveries.isPending && (
        <div role="status">
          <span className="sr-only">{akMT('rasp.integrations.deliveries.loading')}</span>

          <TableSkeleton columns={columns} caption={caption} className="min-w-200" />
        </div>
      )}

      {!data && deliveries.isError && (
        <RaspErrorState error={deliveries.error} onRetry={() => void deliveries.refetch()} />
      )}

      {data && countOf(data.counts, status) === 0 && (
        <RaspEmptyState
          title={
            status
              ? akMT(`rasp.integrations.deliveries.none.${status}`)
              : akMT('rasp.integrations.deliveries.empty')
          }
          hint={status ? undefined : akMT('rasp.integrations.deliveries.emptyHint')}
        />
      )}

      {data && countOf(data.counts, status) > 0 && (
        <>
          <AkTable
            columns={columns}
            data={data.items}
            caption={caption}
            getRowId={(delivery) => delivery.id}
            onRowClick={(delivery) => setOpenId(delivery.id)}
            className="min-w-200"
            hoverable
          />

          <AkPagination
            className="mt-0 rounded-none"
            totalItems={Math.min(countOf(data.counts, status), DEEPEST)}
            limit={limit}
            offset={offset}
            itemPerPageOptions={RASP_DELIVERIES_PAGE_SIZES}
            tableItemLabel={akMT('rasp.integrations.deliveries.label')}
            perPageLabel={akMT('recordPerPage')}
            onPageChange={turnPage}
            onItemPerPageChange={({ limit: size }) => turnPage({ limit: size, offset: 0 })}
          />
        </>
      )}

      <DeliveryPanel
        integration={integration}
        deliveryId={openId}
        canWrite={canWrite}
        onClose={() => setOpenId(undefined)}
      />
    </section>
  );
}
