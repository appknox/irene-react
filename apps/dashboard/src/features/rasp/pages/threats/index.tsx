import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useMatchRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTabs, AkTabsBadge, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';

import {
  raspRiskiestDevicesOptions,
  raspThreatsKey,
  raspThreatSummaryOptions,
} from '@/features/rasp/queries/threats';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { formatRaspCompactCount } from '@/features/rasp/utils/format';

import { ThreatDrawer } from './components/threat-drawer';
import { ThreatFilters } from './components/threat-filters';
import { useThreatsSearch } from './use-threats-search';

const TABS = [
  { id: 'overview', to: '/dashboard/rasp/threats' },
  { id: 'events', to: '/dashboard/rasp/threats/events' },
  { id: 'devices', to: '/dashboard/rasp/threats/devices' },
] as const;

/** How many rows a tab holds; nothing when it could not be counted. */
function TabCount({ query }: Readonly<{ query: { isPending: boolean; count?: string } }>) {
  if (query.isPending) {
    return <AkSkeleton className="h-5 w-6" />;
  }

  return query.count === undefined ? null : <AkTabsBadge>{query.count}</AkTabsBadge>;
}

/**
 * The three tabs. They share the range and the filters, so each link carries
 * them; the page and the drawer belong to the tab they were opened on.
 */
function ThreatTabs() {
  const { search, scope } = useThreatsSearch();
  const { range, app, platform, severity, detection, query } = search;
  const organizationId = useRaspOrganizationId();
  const summary = useQuery(raspThreatSummaryOptions(organizationId, scope));
  const devices = useQuery(raspRiskiestDevicesOptions(organizationId, scope));
  const matchRoute = useMatchRoute();
  const active = TABS.find(({ to }) => matchRoute({ to, fuzzy: false }));

  const counts = {
    overview: undefined,
    events: {
      isPending: summary.isPending,
      count: summary.data && formatRaspCompactCount(summary.data.detections),
    },
    devices: {
      isPending: devices.isPending,
      count:
        devices.data &&
        (devices.data.countIsExact
          ? formatRaspCompactCount(devices.data.count)
          : akMT('rasp.threats.atLeast', { count: formatRaspCompactCount(devices.data.count) })),
    },
  };

  return (
    <AkTabs value={active?.id ?? ''} activationMode="manual">
      <AkTabsList aria-label={akMT('rasp.threats.sections')}>
        {TABS.map(({ id, to }) => (
          <AkTabsTrigger key={id} value={id} asChild>
            <Link
              to={to}
              search={{ range, app, platform, severity, detection, query }}
              data-test-rasp-section-tab={id}
            >
              {akMT(`rasp.threats.tabs.${id}`)}
              {counts[id] && <TabCount query={counts[id]} />}
            </Link>
          </AkTabsTrigger>
        ))}
      </AkTabsList>
    </AkTabs>
  );
}

/**
 * Threat Center: what attackers are doing across every protected app, and what
 * the policy did about it. Holds what its three tabs share: the header, the
 * range and the filters, and the drawer any of them opens.
 */
export function RaspThreatCenterLayout() {
  const queryClient = useQueryClient();
  const matchRoute = useMatchRoute();
  const queryKey = raspThreatsKey(useRaspOrganizationId());
  const isRefreshing = useIsFetching({ queryKey }) > 0;
  const isOverview = Boolean(matchRoute({ to: '/dashboard/rasp/threats', fuzzy: false }));

  /* The page is as fresh as the oldest answer on it. */
  const arrivals = queryClient
    .getQueryCache()
    .findAll({ queryKey, type: 'active' })
    .map((query) => query.state.dataUpdatedAt)
    .filter((at) => at > 0);

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.threats.title')}
        subtitle={akMT('rasp.threats.subtitle')}
        freshness={{
          updatedAt: arrivals.length > 0 ? Math.min(...arrivals) : 0,
          isRefreshing,
          onRefresh: () => void queryClient.invalidateQueries({ queryKey }),
        }}
        actions={
          <AkButton variant="outlined" color="neutral" asChild>
            <Link to="/dashboard/rasp/integrations">{akMT('rasp.threats.integrations')}</Link>
          </AkButton>
        }
      />

      <ThreatTabs />

      <ThreatFilters isList={!isOverview} />

      <Outlet />

      <ThreatDrawer />
    </RaspPage>
  );
}
