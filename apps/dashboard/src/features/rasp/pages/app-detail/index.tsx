import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, linkOptions, Outlet, useMatchRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkRouterLink } from '@irene/ui/ak-router-link';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';
import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { useRaspCan, useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppOverviewOptions, raspAppsKeys } from '@/features/rasp/queries/apps';
import { raspAppsOptions } from '@/features/rasp/queries/common';

/**
 * The tabs of one app: its overview and builds here, and its policy and
 * threats in their own sections, opened on this app.
 *
 * @param appId - The app.
 * @returns The tabs, in order.
 */
const appTabs = (appId: string) => [
  {
    id: 'overview',
    label: akMT('rasp.apps.detail.tabs.overview'),
    link: linkOptions({ to: '/dashboard/rasp/apps/$appId', params: { appId } }),
  },
  {
    id: 'builds',
    label: akMT('rasp.apps.detail.tabs.builds'),
    link: linkOptions({ to: '/dashboard/rasp/apps/$appId/builds', params: { appId } }),
  },
  {
    id: 'policy',
    label: akMT('rasp.apps.detail.tabs.policy'),
    link: linkOptions({ to: '/dashboard/rasp/policy', search: { app: appId } }),
  },
  {
    id: 'threats',
    label: akMT('rasp.apps.detail.tabs.threats'),
    link: linkOptions({ to: '/dashboard/rasp/threats', search: { app: appId } }),
  },
];

/**
 * One app: its header, its tabs and the tab that is open.
 *
 * The header's freshness is the overview's, and refreshing reads everything
 * of this app again, whichever tab is open. A member whose role lacks
 * `apps:read` is told the page is read-only for them, as the console it
 * replaces told them; protecting a new build is offered to a member who may
 * enrol.
 *
 * @param props.appId - The app, from the route.
 */
export function RaspAppDetailLayout({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const matchRoute = useMatchRoute();

  const overview = useQuery(raspAppOverviewOptions(organizationId, appId));
  const apps = useQuery(raspAppsOptions(organizationId));
  const me = useRaspMe();
  const canRead = useRaspCan('apps:read');
  const canProtect = useRaspCan('enrollments:write');

  const appKey = raspAppsKeys.app(organizationId, appId);
  const isRefreshing = useIsFetching({ queryKey: appKey }) > 0;
  const enrolment = apps.data?.find((app) => app.appId === appId);
  const platform = overview.data?.app.platform ?? enrolment?.platform;

  const isBuilds = Boolean(
    matchRoute({ to: '/dashboard/rasp/apps/$appId/builds', params: { appId } })
  );

  return (
    <RaspPage>
      <RaspSectionHeader
        breadcrumbs={[
          {
            title: akMT('rasp.apps.title'),
            link: <AkRouterLink to="/dashboard/rasp/apps">{akMT('rasp.apps.title')}</AkRouterLink>,
          },
          {
            title: appId,
            link: (
              <AkRouterLink to="/dashboard/rasp/apps/$appId" params={{ appId }}>
                {appId}
              </AkRouterLink>
            ),
          },
          {
            title: isBuilds
              ? akMT('rasp.apps.detail.tabs.builds')
              : akMT('rasp.apps.detail.tabs.overview'),
          },
        ]}
        title={appId}
        subtitle={akMT('rasp.apps.detail.subtitle')}
        meta={
          <>
            {platform && <RaspTag label={platform} />}

            {enrolment?.path && (
              <RaspStatusChip
                status={enrolment.path === 'sdk' ? 'ok' : 'off'}
                label={enrolment.path}
              />
            )}
          </>
        }
        freshness={{
          updatedAt: overview.dataUpdatedAt,
          isRefreshing,
          onRefresh: () => void queryClient.invalidateQueries({ queryKey: appKey }),
        }}
        actions={
          canProtect && (
            <AkButton asChild data-test-rasp-protect-action>
              <Link to="/dashboard/rasp/apps/protect" search={{ app: appId }}>
                <AkIcon name="material-symbols:add" />
                {akMT('rasp.apps.detail.protectNewBuild')}
              </Link>
            </AkButton>
          )
        }
      />

      <RaspSectionTabs label={akMT('rasp.apps.detail.sections')} tabs={appTabs(appId)} />

      {me.data && !canRead && (
        <AkAlert variant="warning" data-test-rasp-read-only-notice>
          <AkAlertDescription>{akMT('rasp.apps.detail.readOnly')}</AkAlertDescription>
        </AkAlert>
      )}

      <Outlet />
    </RaspPage>
  );
}
