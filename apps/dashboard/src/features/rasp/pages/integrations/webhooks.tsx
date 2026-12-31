import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsOptions } from '@/features/rasp/queries/integrations';

import { EditPanel } from './components/edit-panel';
import { TestPanel } from './components/test-panel';
import { WebhookAdd } from './components/webhook-add';
import { WebhooksTable, WebhooksTableSkeleton } from './components/webhooks-table';
import { useTestEvent } from './use-test-event';
import { groupIntegrations } from './utils';

/** Every webhook, and the panels that add, edit and test one. */
export function RaspWebhooksPage() {
  const integrations = useQuery(raspIntegrationsOptions(useRaspOrganizationId()));
  const canWrite = useRaspCan('integration:write');
  const [isAdding, setIsAdding] = useState(false);
  const [edited, setEdited] = useState<ApiRaspIntegrationRow>();
  const test = useTestEvent();
  const { webhooks } = groupIntegrations(integrations.data ?? []);
  const isEmpty = integrations.data !== undefined && webhooks.length === 0;

  const add = canWrite && (
    <AkButton onClick={() => setIsAdding(true)} data-test-rasp-add-webhook>
      <AkIcon name="material-symbols:add" />
      {akMT('rasp.integrations.webhooks.add')}
    </AkButton>
  );

  return (
    <RaspPage>
      <RaspSectionHeader
        breadcrumbs={[
          {
            title: akMT('rasp.integrations.title'),
            link: (
              <AkRouterLink to="/dashboard/rasp/integrations">
                {akMT('rasp.integrations.title')}
              </AkRouterLink>
            ),
          },
          { title: akMT('rasp.integrations.webhooks.title') },
        ]}
        title={akMT('rasp.integrations.webhooks.title')}
        subtitle={akMT('rasp.integrations.webhooks.text')}
        actions={!isEmpty && add}
      />

      <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
        {integrations.isPending && <WebhooksTableSkeleton />}

        {integrations.isError && !integrations.data && (
          <RaspErrorState error={integrations.error} onRetry={() => void integrations.refetch()} />
        )}

        {isEmpty && (
          <RaspEmptyState
            title={akMT('rasp.integrations.webhooks.emptyTitle')}
            hint={akMT('rasp.integrations.webhooks.emptyHint')}
            action={add}
          />
        )}

        {webhooks.length > 0 && (
          <WebhooksTable
            webhooks={webhooks}
            canWrite={canWrite}
            onEdit={setEdited}
            onTest={test.start}
          />
        )}
      </section>

      <WebhookAdd isOpen={isAdding} onClose={() => setIsAdding(false)} />

      <EditPanel integration={edited} onClose={() => setEdited(undefined)} />

      <TestPanel test={test} />
    </RaspPage>
  );
}
