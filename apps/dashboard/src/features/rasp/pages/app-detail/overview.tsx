import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import type { ApiRaspAppOverviewRow } from '@irene/api/services/rasp';

import {
  RiskiestDevicesCard,
  TopDetectionsCard,
} from '@/features/rasp/pages/threats/components/overview-lists';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { DetectionsChart } from '@/features/rasp/pages/threats/components/detections-chart';
import { ThreatDrawer } from '@/features/rasp/pages/threats/components/threat-drawer';
import { ThreatRange } from '@/features/rasp/pages/threats/components/threat-filters';
import { RaspThreatsOfAppContext } from '@/features/rasp/pages/threats/use-threats-search';
import { raspAppOverviewOptions } from '@/features/rasp/queries/apps';

import { BuildOverhead } from './components/build-overhead';
import { isRaspLicenceExpired } from './utils';

/** That the licence ran out and what that stops, or that a policy has not reached everyone. */
function AppNotices({
  appId,
  overview,
}: Readonly<{ appId: string; overview: ApiRaspAppOverviewRow }>) {
  const { currentPolicy, licence } = overview;

  return (
    <>
      {isRaspLicenceExpired(overview) && (
        <AkAlert variant="warning" data-test-rasp-licence-notice>
          <AkAlertDescription>
            <span>
              {licence.endsAt
                ? akMT('rasp.apps.overview.expiredOn', {
                    date: dayjs(licence.endsAt).format('D MMM YYYY'),
                  })
                : akMT('rasp.apps.detail.licenceExpired')}{' '}
              {akMT('rasp.apps.overview.expiredMeans')}
            </span>

            <AkRouterLink to="/dashboard/rasp/licensing">
              {akMT('rasp.apps.overview.goToLicensing')}
            </AkRouterLink>
          </AkAlertDescription>
        </AkAlert>
      )}

      {currentPolicy && currentPolicy.rolloutPercent < 100 && (
        <AkAlert variant="info" data-test-rasp-rollout-notice>
          <AkAlertDescription>
            <span>
              {akMT('rasp.apps.overview.rollingOut', {
                version: currentPolicy.version,
                percent: currentPolicy.rolloutPercent,
              })}
            </span>

            <AkRouterLink to="/dashboard/rasp/apps/$appId/policy" params={{ appId }}>
              {akMT('rasp.apps.overview.manageRollout')}
            </AkRouterLink>
          </AkAlertDescription>
        </AkAlert>
      )}
    </>
  );
}

/**
 * An app's Overview tab: what needs attention, what was detected on the app,
 * and what its protection costs. Each card reads and fails on its own.
 *
 * An app whose licence expired no longer reports, so it says that rather than
 * draw charts that would read as an app nobody attacks.
 *
 * @param props.appId - The app.
 */
export function RaspAppOverview({ appId }: Readonly<{ appId: string }>) {
  const { data, error, isError, refetch } = useQuery(
    raspAppOverviewOptions(useRaspOrganizationId(), appId)
  );

  return (
    <RaspThreatsOfAppContext value={appId}>
      {isError && !data && <RaspErrorState error={error} onRetry={() => void refetch()} />}
      {data && <AppNotices appId={appId} overview={data} />}

      {data && isRaspLicenceExpired(data) ? (
        <section className="rounded-lg border border-border bg-background">
          <RaspEmptyState
            title={akMT('rasp.apps.overview.noTelemetry')}
            hint={akMT('rasp.apps.overview.noTelemetryHint')}
          />
        </section>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <DetectionsChart actions={<ThreatRange />} />

            <TopDetectionsCard />
          </div>

          <RiskiestDevicesCard />
        </>
      )}

      {data?.latestBuild && (
        <RaspPanel
          title={akMT('rasp.apps.budget.title')}
          note={akMT('rasp.apps.budget.ofLatestBuild')}
        >
          <RaspPanelBody>
            <BuildOverhead build={data.latestBuild} />
          </RaspPanelBody>
        </RaspPanel>
      )}

      <ThreatDrawer />
    </RaspThreatsOfAppContext>
  );
}
