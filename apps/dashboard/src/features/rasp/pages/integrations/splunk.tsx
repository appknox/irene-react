import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkRouterLink } from '@irene/ui/ak-router-link';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsOptions } from '@/features/rasp/queries/integrations';

import { IntegrationPage } from './components/integration-page';
import { IntegrationSkeleton } from './components/integration-skeleton';
import { groupIntegrations } from './utils';

const trail = () => [
  {
    title: akMT('rasp.integrations.title'),
    link: (
      <AkRouterLink to="/dashboard/rasp/integrations">
        {akMT('rasp.integrations.title')}
      </AkRouterLink>
    ),
  },
  { title: akMT('rasp.integrations.splunk.name') },
];

/** The page of the organization's one Splunk. */
export function RaspSplunkPage() {
  const integrations = useQuery(raspIntegrationsOptions(useRaspOrganizationId()));
  const navigate = useNavigate();
  const { splunk } = groupIntegrations(integrations.data ?? []);

  if (splunk) {
    return (
      <IntegrationPage
        integration={splunk}
        breadcrumbs={trail()}
        onDeleted={() => void navigate({ to: '/dashboard/rasp/integrations' })}
      />
    );
  }

  return (
    <RaspPage>
      <RaspSectionHeader breadcrumbs={trail()} title={akMT('rasp.integrations.splunk.name')} />

      {integrations.isPending && <IntegrationSkeleton />}

      {integrations.isError && !integrations.data && (
        <RaspErrorState error={integrations.error} onRetry={() => void integrations.refetch()} />
      )}

      {integrations.data && (
        <RaspEmptyState
          title={akMT('rasp.integrations.notConnected.title')}
          action={
            <AkButton asChild variant="outlined" color="neutral">
              <Link to="/dashboard/rasp/integrations">
                {akMT('rasp.integrations.notConnected.back')}
              </Link>
            </AkButton>
          }
        />
      )}
    </RaspPage>
  );
}
