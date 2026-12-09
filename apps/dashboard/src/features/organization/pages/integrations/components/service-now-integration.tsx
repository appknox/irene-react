import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import serviceNowIcon from '@irene/ui/images/service-now.png';

import { ORGANIZATION_SETTINGS_TABS } from '@/features/organization/layout/settings-tabs';
import { useOrganization } from '@/hooks/use-organization';
import { serviceNowIntegrationOptions } from '@/queries/integration';

import { IntegrationCard } from './integration-card';

/**
 * ServiceNow, which is set up on a screen of its own.
 *
 * The card only says whether the organization is connected and leads to that
 * screen, as irene's does: the instance, the table and the field mapping are
 * asked for there, across two steps that no drawer would hold.
 *
 * A connection counts as made only once it is complete. Credentials saved by a
 * run that was abandoned before a table was chosen leave the integration
 * unfinished, and the card reads it as not connected so the screen opens on the
 * step still to be done.
 */
export function ServiceNowIntegration() {
  const navigate = useNavigate();
  const { selected } = useOrganization();

  const serviceNow = useQuery(serviceNowIntegrationOptions(selected?.id));

  const connection = serviceNow.data ?? null;

  const isConnected = Boolean(
    connection?.instance_url && connection?.username && connection?.is_complete
  );

  return (
    <IntegrationCard
      isLoading={serviceNow.isPending}
      data={{
        id: 'ServiceNow',
        title: akMT('serviceNow.newTitle'),
        description: akMT('serviceNowIntegrationDesc'),
        logo: serviceNowIcon,
        isIntegrated: isConnected,
      }}
      onIntegrate={() => void navigate({ to: ORGANIZATION_SETTINGS_TABS.serviceNow })}
    />
  );
}
