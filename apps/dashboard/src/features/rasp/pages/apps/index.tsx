import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspEventsDigestOptions, raspOverviewOptions } from '@/features/rasp/queries/apps';
import { raspAppsOptions } from '@/features/rasp/queries/common';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspAppsTable } from './components/apps-table';
import { RaspAppsTiles } from './components/apps-tiles';

/**
 * The apps the organization protects: the last day's figures over them, then
 * every enrolled app with its detections and blocks.
 *
 * The registry, the digest and the production window are read on their own,
 * so a refusal of one leaves the others showing; the digest is read again
 * every 30 seconds. Protecting a build is offered to a member who may enrol.
 */
export function RaspAppsPage() {
  const organizationId = useRaspOrganizationId();
  const apps = useQuery(raspAppsOptions(organizationId));
  const digest = useQuery(raspEventsDigestOptions(organizationId));
  const overview = useQuery(raspOverviewOptions(organizationId));
  const canProtect = useRaspCan('enrollments:write');

  const rows = apps.data ?? [];

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.apps.title')}
        subtitle={
          apps.isPending
            ? akMT('rasp.common.ellipsis')
            : akMT('rasp.apps.list.subtitle', { count: rows.length })
        }
        freshness={raspFreshnessOf(apps, digest, overview)}
        actions={
          canProtect && (
            <AkButton asChild data-test-rasp-protect-action>
              <Link to="/dashboard/rasp/apps/protect">
                <AkIcon name="material-symbols:add" />
                {akMT('rasp.apps.protect.title')}
              </Link>
            </AkButton>
          )
        }
      />

      <RaspAppsTiles appCount={rows.length} digest={digest} overview={overview} />

      <RaspPanel title={akMT('rasp.apps.title')} note={akMT('rasp.apps.list.panelNote')}>
        {apps.isPending && <RaspLoadingState />}

        {apps.isError && <RaspErrorState error={apps.error} onRetry={() => void apps.refetch()} />}

        {apps.isSuccess && rows.length === 0 && (
          <RaspEmptyState
            title={akMT('rasp.apps.list.emptyTitle')}
            hint={akMT('rasp.apps.list.emptyHint')}
          />
        )}

        {rows.length > 0 && <RaspAppsTable apps={rows} digest={digest.data} />}
      </RaspPanel>
    </RaspPage>
  );
}
