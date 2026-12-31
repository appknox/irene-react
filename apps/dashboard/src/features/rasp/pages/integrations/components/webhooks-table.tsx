import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { PillPlaceholder } from '@/features/rasp/pages/threats/components/table-cells';

import { integrationName } from '../utils';
import { IntegrationMenu } from './integration-menu';
import { IntegrationStatus } from './integration-status';

/** What a row's menu opens. */
interface WebhookActions {
  onEdit: (webhook: ApiRaspIntegrationRow) => void;
  onTest: (webhook: ApiRaspIntegrationRow) => void;
}

const column = createAkTableColumns<ApiRaspIntegrationRow>();

/** A placeholder bar of one length. */
const bar = (width: string) => () => <AkSkeleton className="h-4" width={width} />;

/** The columns, the last of them only for a member who may change a webhook. */
const webhookColumns = (actions?: WebhookActions) =>
  column.columns([
    column.accessor('name', {
      header: () => akMT('rasp.integrations.webhooks.columns.name'),
      meta: { width: '18%', placeholder: bar('60%') },
      cell: ({ row: { original: webhook } }) => (
        <AkRouterLink
          to="/dashboard/rasp/integrations/webhooks/$webhookId"
          params={{ webhookId: webhook.id }}
          className="block truncate font-semibold"
          title={integrationName(webhook)}
          data-test-rasp-webhook-link
        >
          {integrationName(webhook)}
        </AkRouterLink>
      ),
    }),

    column.accessor('url', {
      header: () => akMT('rasp.integrations.webhooks.columns.endpoint'),
      meta: { width: '23%', placeholder: bar('80%') },
      cell: ({ getValue }) => (
        <span className="block truncate" title={getValue()}>
          {getValue().replace(/^https:\/\//, '')}
        </span>
      ),
    }),

    column.accessor('minSeverity', {
      header: () => akMT('rasp.integrations.webhooks.columns.events'),
      meta: { width: '18%', placeholder: bar('50%') },
      cell: ({ getValue }) => akMT(`rasp.integrations.events.${getValue()}`),
    }),

    column.accessor('lastAttemptAt', {
      header: () => akMT('rasp.integrations.webhooks.columns.lastAttempt'),
      meta: { width: '18%', placeholder: bar('70%') },
      cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
    }),

    column.accessor('status', {
      header: () => akMT('rasp.integrations.webhooks.columns.status'),
      meta: { width: '13%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => <IntegrationStatus status={getValue()} />,
    }),

    ...(actions
      ? [
          column.display({
            id: 'actions',
            header: () => akMT('rasp.integrations.webhooks.columns.actions'),
            meta: { width: '10%', placeholder: () => <AkSkeleton className="size-6" /> },
            cell: ({ row: { original: webhook } }) => (
              <IntegrationMenu
                integration={webhook}
                onEdit={() => actions.onEdit(webhook)}
                onTest={() => actions.onTest(webhook)}
              />
            ),
          }),
        ]
      : []),
  ]);

/** The table before the webhooks have arrived: its headings over three placeholder rows. */
export const WebhooksTableSkeleton = () => (
  <div role="status">
    <span className="sr-only">{akMT('rasp.integrations.webhooks.loading')}</span>

    <TableSkeleton
      columns={webhookColumns()}
      caption={akMT('rasp.integrations.webhooks.tableCaption')}
      rows={3}
      className="min-w-220"
    />
  </div>
);

/** Props for `WebhooksTable`. */
interface WebhooksTableProps extends WebhookActions {
  webhooks: ApiRaspIntegrationRow[];
  canWrite: boolean;
}

/**
 * Every webhook: its address, what it gets and whether it takes it.
 *
 * @param props.webhooks - The webhooks.
 * @param props.canWrite - Whether the member may change them.
 * @param props.onEdit - Called with the webhook to edit.
 * @param props.onTest - Called with the webhook to send a test event to.
 */
export function WebhooksTable({
  webhooks,
  canWrite,
  onEdit,
  onTest,
}: Readonly<WebhooksTableProps>) {
  const columns = useMemo(
    () => webhookColumns(canWrite ? { onEdit, onTest } : undefined),
    [canWrite, onEdit, onTest]
  );

  return (
    <AkTable
      columns={columns}
      data={webhooks}
      caption={akMT('rasp.integrations.webhooks.tableCaption')}
      getRowId={(webhook) => webhook.id}
      className="min-w-220"
      data-test-rasp-webhooks-table
    />
  );
}
