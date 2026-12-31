import dayjs from 'dayjs';
import { useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTabs, AkTabsContent, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import type { AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';

import { useIntegrationSearch } from '../use-integration-search';
import { useTestEvent } from '../use-test-event';
import { integrationName } from '../utils';
import { EditPanel } from './edit-panel';
import { IntegrationDeliveries } from './integration-deliveries';
import { IntegrationMenu } from './integration-menu';
import { IntegrationNotes } from './integration-notes';
import { IntegrationOverview } from './integration-overview';
import { IntegrationStatus } from './integration-status';
import { TestPanel } from './test-panel';

/** Since when it is connected, and who connected it. */
function connectedText({ createdAt, createdBy }: ApiRaspIntegrationRow) {
  const date = dayjs(createdAt).format('D MMM YYYY');

  return createdBy
    ? akMT('rasp.integrations.connectedOnBy', { date, name: createdBy })
    : akMT('rasp.integrations.connectedOn', { date });
}

/** Props for `IntegrationPage`. */
interface IntegrationPageProps {
  integration: ApiRaspIntegrationRow;
  breadcrumbs: AkBreadcrumb[];
  onDeleted: () => void;
}

/**
 * The page of one integration, the same for Splunk and a webhook: whether it
 * takes events, its last 24 hours and settings, and its deliveries.
 *
 * @param props.integration - The integration.
 * @param props.breadcrumbs - The way back.
 * @param props.onDeleted - Called once it is deleted.
 */
export function IntegrationPage({
  integration,
  breadcrumbs,
  onDeleted,
}: Readonly<IntegrationPageProps>): ReactNode {
  const canWrite = useRaspCan('integration:write');
  const { search, change } = useIntegrationSearch();
  const [edited, setEdited] = useState<ApiRaspIntegrationRow>();
  const test = useTestEvent();

  return (
    <RaspPage>
      <RaspSectionHeader
        breadcrumbs={breadcrumbs}
        title={integrationName(integration)}
        subtitle={connectedText(integration)}
        meta={<IntegrationStatus status={integration.status} />}
        actions={
          canWrite && (
            <>
              <AkButton variant="outlined" color="neutral" onClick={() => setEdited(integration)}>
                {akMT('rasp.integrations.actions.edit')}
              </AkButton>

              {integration.status !== 'paused' && (
                <AkButton onClick={() => test.start(integration)}>
                  {akMT('rasp.integrations.actions.test')}
                </AkButton>
              )}

              <IntegrationMenu
                integration={integration}
                isSplunk={integration.kind === 'splunk'}
                onDeleted={onDeleted}
              />
            </>
          )
        }
      />

      <IntegrationNotes
        integration={integration}
        onViewFailed={() => change({ tab: 'deliveries', status: 'failed' })}
      />

      <AkTabs
        value={search.tab ?? 'overview'}
        onValueChange={(tab) => change({ tab: tab === 'deliveries' ? tab : undefined })}
      >
        <AkTabsList aria-label={akMT('rasp.integrations.tabs.label')}>
          <AkTabsTrigger value="overview">{akMT('rasp.integrations.tabs.overview')}</AkTabsTrigger>

          <AkTabsTrigger value="deliveries">
            {akMT('rasp.integrations.tabs.deliveries')}
          </AkTabsTrigger>
        </AkTabsList>

        <AkTabsContent value="overview">
          <IntegrationOverview integration={integration} />
        </AkTabsContent>

        <AkTabsContent value="deliveries">
          <IntegrationDeliveries integration={integration} canWrite={canWrite} />
        </AkTabsContent>
      </AkTabs>

      <EditPanel integration={edited} onClose={() => setEdited(undefined)} />

      <TestPanel test={test} />
    </RaspPage>
  );
}
