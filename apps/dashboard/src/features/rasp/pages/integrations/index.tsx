import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import splunkIcon from '@irene/ui/images/splunk-icon.png';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsOptions } from '@/features/rasp/queries/integrations';

import { IntegrationCard } from './components/integration-card';
import { OtherIntegrations } from './components/other-integrations';
import { SplunkConnect } from './components/splunk-connect';
import { WebhookAdd } from './components/webhook-add';
import { groupIntegrations, webhooksStatus } from './utils';

/**
 * Where events go besides the console: the organization's Splunk and its
 * webhooks, each connected here or managed on a page of its own.
 */
export function RaspIntegrationsPage() {
  const integrations = useQuery(raspIntegrationsOptions(useRaspOrganizationId()));
  const canWrite = useRaspCan('integration:write');
  const [connecting, setConnecting] = useState<'splunk' | 'webhook'>();
  const { splunk, webhooks, others } = groupIntegrations(integrations.data ?? []);
  const isUnread = integrations.isError && !integrations.data;

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.integrations.title')}
        subtitle={akMT('rasp.integrations.subtitle')}
      />

      {isUnread ? (
        <RaspErrorState error={integrations.error} onRetry={() => void integrations.refetch()} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4">
          <IntegrationCard
            id="splunk"
            logo={<img src={splunkIcon} alt="" className="max-h-full max-w-full" />}
            name={akMT('rasp.integrations.splunk.name')}
            text={akMT('rasp.integrations.splunk.text')}
            isLoading={integrations.isPending}
            status={splunk?.status}
            manage={
              <AkButton asChild variant="outlined" color="neutral" size="sm">
                <Link
                  to="/dashboard/rasp/integrations/splunk"
                  aria-label={`${akMT('rasp.integrations.manage')} ${akMT('rasp.integrations.splunk.name')}`}
                >
                  {akMT('rasp.integrations.manage')}
                </Link>
              </AkButton>
            }
            onConnect={canWrite ? () => setConnecting('splunk') : undefined}
          />

          <IntegrationCard
            id="webhooks"
            logo={<AkIcon name="lucide:webhook" className="size-8" />}
            name={akMT('rasp.integrations.webhooks.title')}
            text={akMT('rasp.integrations.webhooks.text')}
            isLoading={integrations.isPending}
            status={webhooksStatus(webhooks)}
            manage={
              <AkButton asChild variant="outlined" color="neutral" size="sm">
                <Link
                  to="/dashboard/rasp/integrations/webhooks"
                  aria-label={`${akMT('rasp.integrations.manage')} ${akMT('rasp.integrations.webhooks.title')}`}
                >
                  {akMT('rasp.integrations.manage')}
                </Link>
              </AkButton>
            }
            onConnect={canWrite ? () => setConnecting('webhook') : undefined}
          />
        </div>
      )}

      {others.length > 0 && <OtherIntegrations integrations={others} canWrite={canWrite} />}

      <SplunkConnect isOpen={connecting === 'splunk'} onClose={() => setConnecting(undefined)} />

      <WebhookAdd isOpen={connecting === 'webhook'} onClose={() => setConnecting(undefined)} />
    </RaspPage>
  );
}
