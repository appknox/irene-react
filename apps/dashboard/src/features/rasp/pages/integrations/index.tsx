import { useQuery } from '@tanstack/react-query';
import { Link, Outlet } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSinksOptions } from '@/features/rasp/queries/integrations';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RASP_ADD_SINK_ID } from './anchors';

/**
 * The Integrations section: its header around the sinks events go to.
 *
 * The header's freshness is the sinks', read again every 10 seconds. Adding a
 * sink is offered to a member who may write integrations, and leads to the
 * form below the sinks.
 */
export function RaspIntegrationsLayout() {
  const sinks = useQuery(raspSinksOptions(useRaspOrganizationId()));
  const canWrite = useRaspCan('integration:write');

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.integrations.title')}
        subtitle={akMT('rasp.integrations.subtitle')}
        freshness={raspFreshnessOf(sinks)}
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

      <Outlet />
    </RaspPage>
  );
}
