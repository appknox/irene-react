import { useQuery } from '@tanstack/react-query';
import { Link, linkOptions, Outlet, useMatchRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspReportsOptions, raspSinksOptions } from '@/features/rasp/queries/integrations';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RASP_ADD_SINK_ID } from './anchors';

/** The tabs of the Integrations section, in order. */
const integrationsTabs = () => [
  {
    id: 'sinks',
    label: akMT('rasp.integrations.tabs.sinks'),
    link: linkOptions({ to: '/dashboard/rasp/integrations' }),
  },
  {
    id: 'reports',
    label: akMT('rasp.integrations.tabs.reports'),
    link: linkOptions({ to: '/dashboard/rasp/integrations/reports' }),
  },
];

/**
 * The Integrations section: its header and tabs around whichever tab is open,
 * the sinks events go to or the scheduled reports.
 *
 * The header's freshness is the open tab's: the sinks, read again every 10
 * seconds, or the reports. Adding a sink is offered to a member who may write
 * integrations, and leads to the form on the Sinks tab from either tab.
 */
export function RaspIntegrationsLayout() {
  const organizationId = useRaspOrganizationId();
  const matchRoute = useMatchRoute();
  const canWrite = useRaspCan('integration:write');

  const isReports = Boolean(matchRoute({ to: '/dashboard/rasp/integrations/reports' }));

  const sinks = useQuery({
    ...raspSinksOptions(organizationId),
    enabled: Boolean(organizationId) && !isReports,
  });

  const reports = useQuery({
    ...raspReportsOptions(organizationId),
    enabled: Boolean(organizationId) && isReports,
  });

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.integrations.title')}
        subtitle={akMT('rasp.integrations.subtitle')}
        freshness={raspFreshnessOf(isReports ? reports : sinks)}
        actions={
          canWrite && (
            <AkButton asChild data-test-rasp-add-sink-action>
              <Link to="/dashboard/rasp/integrations" hash={RASP_ADD_SINK_ID}>
                <AkIcon name="material-symbols:add" />
                {akMT('rasp.integrations.addSink')}
              </Link>
            </AkButton>
          )
        }
      />

      <RaspSectionTabs label={akMT('rasp.integrations.sections')} tabs={integrationsTabs()} />

      <Outlet />
    </RaspPage>
  );
}
