import { useQuery } from '@tanstack/react-query';
import { linkOptions, Outlet } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkBreadcrumbs } from '@irene/ui/ak-breadcrumbs';
import { AkRouterLink } from '@irene/ui/ak-router-link';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppOverviewOptions } from '@/features/rasp/queries/apps';
import { raspAppsOptions } from '@/features/rasp/queries/common';
import { formatRaspCompactCount } from '@/features/rasp/utils/format';

import { RaspAppHeader } from './components/app-header';

/** A tab's count, absent at zero and while it is not known. */
const tabCount = (count: number | undefined) => (count ? formatRaspCompactCount(count) : undefined);

/**
 * One app: its trail, its header, its tabs and the tab that is open.
 *
 * Builds counts every build, and Threats the detections of the last seven days
 * whatever range that tab shows. The policy keeps a section of its own, opened
 * on this app.
 *
 * @param props.appId - The app, from the route.
 */
export function RaspAppDetailLayout({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const overview = useQuery(raspAppOverviewOptions(organizationId, appId));
  const apps = useQuery(raspAppsOptions(organizationId));
  const listed = apps.data?.find((app) => app.appId === appId);
  const counts = overview.data?.counts;

  return (
    <RaspPage>
      <AkBreadcrumbs
        separator="/"
        items={[
          {
            title: akMT('rasp.apps.list.title'),
            link: (
              <AkRouterLink to="/dashboard/rasp/apps">{akMT('rasp.apps.list.title')}</AkRouterLink>
            ),
          },
          { title: akMT('rasp.apps.detail.title') },
        ]}
      />

      <RaspAppHeader
        appId={appId}
        name={listed?.name ?? null}
        iconUrl={listed?.iconUrl ?? null}
        overview={overview.data}
        isPending={overview.isPending}
      />

      <RaspSectionTabs
        label={akMT('rasp.apps.detail.sections')}
        tabs={[
          {
            id: 'overview',
            label: akMT('rasp.apps.detail.tabs.overview'),
            link: linkOptions({ to: '/dashboard/rasp/apps/$appId', params: { appId } }),
          },
          {
            id: 'builds',
            label: akMT('rasp.apps.detail.tabs.builds'),
            count: tabCount(counts?.builds),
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
            count: tabCount(counts?.detections),
            link: linkOptions({ to: '/dashboard/rasp/apps/$appId/threats', params: { appId } }),
          },
          {
            id: 'settings',
            label: akMT('rasp.apps.detail.tabs.settings'),
            link: linkOptions({ to: '/dashboard/rasp/apps/$appId/settings', params: { appId } }),
          },
        ]}
      />

      <Outlet />
    </RaspPage>
  );
}
