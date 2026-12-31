import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkRouterLink } from '@irene/ui/ak-router-link';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsOptions } from '@/features/rasp/queries/integrations';

import { IntegrationPage } from './components/integration-page';
import { IntegrationSkeleton } from './components/integration-skeleton';
import { groupIntegrations, integrationName } from './utils';

/** The way back, above the webhook's name. */
const trail = (name: string) => [
  {
    title: akMT('rasp.integrations.title'),
    link: (
      <AkRouterLink to="/dashboard/rasp/integrations">
        {akMT('rasp.integrations.title')}
      </AkRouterLink>
    ),
  },
  {
    title: akMT('rasp.integrations.webhooks.title'),
    link: (
      <AkRouterLink to="/dashboard/rasp/integrations/webhooks">
        {akMT('rasp.integrations.webhooks.title')}
      </AkRouterLink>
    ),
  },
  { title: name },
];

/**
 * The page of one webhook.
 *
 * @param props.webhookId - The webhook, from the route.
 */
export function RaspWebhookPage({ webhookId }: Readonly<{ webhookId: string }>) {
  const integrations = useQuery(raspIntegrationsOptions(useRaspOrganizationId()));
  const navigate = useNavigate();
  const { webhooks } = groupIntegrations(integrations.data ?? []);
  const webhook = webhooks.find(({ id }) => id === webhookId);

  if (webhook) {
    return (
      <IntegrationPage
        integration={webhook}
        breadcrumbs={trail(integrationName(webhook))}
        onDeleted={() => void navigate({ to: '/dashboard/rasp/integrations/webhooks' })}
      />
    );
  }

  return (
    <RaspPage>
      {integrations.isPending && <IntegrationSkeleton />}

      {integrations.isError && !integrations.data && (
        <RaspErrorState error={integrations.error} onRetry={() => void integrations.refetch()} />
      )}

      {integrations.data && (
        <RaspEmptyState
          title={akMT('rasp.integrations.unknown.title')}
          hint={akMT('rasp.integrations.unknown.hint')}
          action={
            <AkButton asChild variant="outlined" color="neutral">
              <Link to="/dashboard/rasp/integrations/webhooks">
                {akMT('rasp.integrations.unknown.back')}
              </Link>
            </AkButton>
          }
        />
      )}
    </RaspPage>
  );
}
