import { useQuery } from '@tanstack/react-query';
import { linkOptions } from '@tanstack/react-router';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTabs, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { ApiRaspTopApp } from '@irene/api/services/rasp';

import {
  raspRiskiestDevicesOptions,
  raspTopAppsOptions,
  raspTopDetectionsOptions,
} from '@/features/rasp/queries/threats';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspDetectionName, SEVERITY_FILL } from '@/features/rasp/pages/threats/utils';

import { useThreatsSearch } from '../use-threats-search';
import { RankedList, RankedListSkeleton } from './ranked-list';
import { ThreatCard } from './threat-card';

/** What a ranking says when nothing was detected. */
const NothingDetected = () => (
  <RaspEmptyState
    title={akMT('rasp.threats.overviewEmpty.title')}
    hint={akMT('rasp.threats.overviewEmpty.hint')}
  />
);

/** The detections seen most; each opens its events. */
export function TopDetectionsCard() {
  const { search, scope, ofApp } = useThreatsSearch();
  const { range, app, platform } = search;
  const detections = useQuery(raspTopDetectionsOptions(useRaspOrganizationId(), scope));

  return (
    <ThreatCard
      title={akMT('rasp.threats.topDetections.title')}
      query={detections}
      loadingLabel={akMT('rasp.threats.topDetections.loading')}
      skeleton={<RankedListSkeleton />}
    >
      {(rows) =>
        rows.length === 0 ? (
          <NothingDetected />
        ) : (
          <RankedList
            rows={rows.map(({ detection, severity, count }) => ({
              id: detection,
              name: raspDetectionName(detection),
              count,
              fill: SEVERITY_FILL[severity],
              link: ofApp
                ? linkOptions({
                    to: '/dashboard/rasp/apps/$appId/threats',
                    params: { appId: ofApp },
                    search: { range, detection },
                  })
                : linkOptions({
                    to: '/dashboard/rasp/threats/events',
                    search: { range, app, platform, detection },
                  }),
            }))}
          />
        )
      }
    </ThreatCard>
  );
}

/** What a row of the top apps is called: the app, or one version of it. */
function topAppName({ appId, appVersion }: ApiRaspTopApp, by: 'app' | 'version') {
  if (by === 'app') {
    return appId;
  }

  return appVersion
    ? akMT('rasp.threats.topApps.withVersion', { app: appId, version: appVersion })
    : akMT('rasp.threats.topApps.unknownVersion', { app: appId });
}

/** The apps, or their versions, with the most detections; each opens the app's events. */
export function TopAppsCard() {
  const { search, scope } = useThreatsSearch();
  const { range, platform } = search;
  const [by, setBy] = useState<'app' | 'version'>('app');
  const apps = useQuery(raspTopAppsOptions(useRaspOrganizationId(), { ...scope, by }));

  return (
    <ThreatCard
      title={akMT('rasp.threats.topApps.title')}
      actions={
        <AkTabs value={by} onValueChange={(next) => setBy(next === 'version' ? next : 'app')}>
          <AkTabsList variant="segmented" aria-label={akMT('rasp.threats.topApps.by')}>
            <AkTabsTrigger value="app">{akMT('rasp.threats.topApps.app')}</AkTabsTrigger>

            <AkTabsTrigger value="version">{akMT('rasp.threats.topApps.version')}</AkTabsTrigger>
          </AkTabsList>
        </AkTabs>
      }
      query={apps}
      loadingLabel={akMT('rasp.threats.topApps.loading')}
      skeleton={<RankedListSkeleton />}
    >
      {(rows) =>
        rows.length === 0 ? (
          <NothingDetected />
        ) : (
          <RankedList
            rows={rows.map((row) => ({
              id: `${row.appId} ${row.appVersion}`,
              name: topAppName(row, by),
              count: row.count,
              fill: cn('bg-info'),
              link: linkOptions({
                to: '/dashboard/rasp/threats/events',
                search: { range, platform, app: row.appId },
              }),
            }))}
          />
        )
      }
    </ThreatCard>
  );
}

/** The few devices of highest risk; each opens in the drawer. */
export function RiskiestDevicesCard() {
  const { search, scope, ofApp, openDrawer } = useThreatsSearch();
  const { range, app, platform } = search;
  const devices = useQuery(raspRiskiestDevicesOptions(useRaspOrganizationId(), scope));

  return (
    <ThreatCard
      title={akMT('rasp.threats.risky.title')}
      actions={
        ofApp ? (
          <AkRouterLink
            to="/dashboard/rasp/apps/$appId/threats"
            params={{ appId: ofApp }}
            search={{ range, view: 'devices' }}
          >
            {akMT('rasp.threats.risky.all')}
          </AkRouterLink>
        ) : (
          <AkRouterLink to="/dashboard/rasp/threats/devices" search={{ range, app, platform }}>
            {akMT('rasp.threats.risky.all')}
          </AkRouterLink>
        )
      }
      query={devices}
      loadingLabel={akMT('rasp.threats.risky.loading')}
      skeleton={
        <div className="flex flex-col">
          {['55%', '40%', '50%', '45%'].map((width) => (
            <span key={width} className="flex h-15 items-center justify-between px-4">
              <AkSkeleton className="h-4" width={width} />

              <AkSkeleton className="h-5 w-8" />
            </span>
          ))}
        </div>
      }
    >
      {({ results }) =>
        results.length === 0 ? (
          <RaspEmptyState title={akMT('rasp.threats.risky.empty')} />
        ) : (
          <ul className="divide-y divide-border">
            {results.map((device) => (
              <li key={device.id}>
                <button
                  type="button"
                  className="
                    flex h-15 w-full cursor-pointer items-center justify-between gap-3 px-4
                    text-left
                    hover:bg-hover-light
                  "
                  onClick={() => openDrawer({ device: device.id })}
                  data-test-rasp-risky-device
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{device.model ?? akMT('rasp.common.none')}</span>

                    <span className="truncate font-mono text-sm text-foreground-muted">
                      {device.installId}
                    </span>
                  </span>

                  <AkTypography
                    tag="span"
                    fontWeight="bold"
                    aria-label={akMT('rasp.threats.risky.risk', { risk: device.risk })}
                  >
                    {device.risk}
                  </AkTypography>
                </button>
              </li>
            ))}
          </ul>
        )
      }
    </ThreatCard>
  );
}
