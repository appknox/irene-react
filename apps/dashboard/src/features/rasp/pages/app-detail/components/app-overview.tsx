import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppOverviewRow } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import {
  RaspStatusChip,
  RaspTag,
  type RaspStatus,
} from '@/features/rasp/components/rasp-status-chip';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppOverviewOptions } from '@/features/rasp/queries/apps';
import { formatRaspCount, formatRaspMetric } from '@/features/rasp/utils/format';

/**
 * What carries the protection, as the rows say it: a wrap job derives the
 * wrapper; with none, the carrier is unknown, never assumed to be the SDK.
 *
 * @param overview - The app's overview.
 * @returns The carrier, and how it is known.
 */
function carrierText({ latestBuild }: ApiRaspAppOverviewRow) {
  return latestBuild
    ? `${latestBuild.carrier} (${latestBuild.provenanceState})`
    : akMT('rasp.apps.overview.carrierUnknown');
}

/**
 * The licence's status, mirrored from the ladder the wrap and ingest doors
 * walk: allowed is green, a revoked or expired licence red, any other refusal
 * a warning. The page mirrors the verdict, it never decides it.
 *
 * @param licence - The overview's licence.
 * @returns The status chip to draw.
 */
function licenceStatus({ state, operationVerdict }: ApiRaspAppOverviewRow['licence']): RaspStatus {
  if (operationVerdict === 'allowed') {
    return 'ok';
  }

  return state === 'revoked' || state === 'expired' ? 'blocked' : 'warned';
}

/**
 * The app's latest wrap job and its current policy, side by side.
 *
 * @param props.overview - The app's overview.
 */
function LatestBuildAndPolicy({ overview }: Readonly<{ overview: ApiRaspAppOverviewRow }>) {
  const { latestBuild, currentPolicy } = overview;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(360px,1fr))] gap-4">
      <RaspPanel title={akMT('rasp.apps.overview.latestBuild')}>
        {latestBuild ? (
          <RaspPanelBody>
            <div className="flex flex-wrap gap-2">
              <RaspTag label={latestBuild.status} />

              <RaspTag label={latestBuild.carrier} />

              <RaspTag label={latestBuild.provenanceState} />
            </div>

            <AkTypography
              variant="body2"
              className="font-mono break-all"
              data-test-rasp-latest-build-digest
            >
              {latestBuild.outputSha256 ?? akMT('rasp.apps.overview.noOutputDigest')}
            </AkTypography>

            <AkTypography variant="body2" color="textSecondary">
              {akMT('rasp.apps.overview.latestBuildNote', {
                revision: latestBuild.profileRevision,
              })}
            </AkTypography>
          </RaspPanelBody>
        ) : (
          <RaspEmptyState
            title={akMT('rasp.apps.overview.noBuildTitle')}
            hint={akMT('rasp.apps.overview.noBuildHint')}
          />
        )}
      </RaspPanel>

      <RaspPanel title={akMT('rasp.apps.overview.currentPolicy')}>
        {currentPolicy ? (
          <RaspPanelBody>
            <div className="flex flex-wrap gap-2">
              <RaspTag
                mono
                label={akMT('rasp.apps.overview.policyVersion', { version: currentPolicy.version })}
              />

              <RaspStatusChip
                status={currentPolicy.signed ? 'ok' : 'warned'}
                label={
                  currentPolicy.signed
                    ? akMT('rasp.apps.overview.signed')
                    : akMT('rasp.apps.overview.unsigned')
                }
              />

              <RaspTag
                label={akMT('rasp.apps.overview.rollout', {
                  percent: currentPolicy.rolloutPercent,
                })}
              />
            </div>

            <AkTypography variant="body2" color="textSecondary">
              {akMT('rasp.apps.overview.servedAtUnknown')}
            </AkTypography>
          </RaspPanelBody>
        ) : (
          <RaspEmptyState
            title={akMT('rasp.apps.overview.noPolicyTitle')}
            hint={akMT('rasp.apps.overview.noPolicyHint')}
          />
        )}
      </RaspPanel>
    </div>
  );
}

/**
 * What an app actually is, joined from the rows that own the truth: its
 * carrier, the detections of the window, the denied effects the runtime
 * reported, its licence, its latest wrap job and its current policy. Whatever
 * no row says stays unknown.
 *
 * @param props.appId - The app.
 */
export function RaspAppOverview({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const overview = useQuery(raspAppOverviewOptions(organizationId, appId));

  if (overview.isPending) {
    return <RaspLoadingState />;
  }

  if (overview.isError) {
    return <RaspErrorState error={overview.error} onRetry={() => void overview.refetch()} />;
  }

  const { latestBuild, metrics, licence } = overview.data;

  return (
    <div className="flex flex-col gap-6" data-test-rasp-app-overview>
      <RaspStatTiles>
        <RaspStatTile
          label={akMT('rasp.apps.overview.carrier')}
          value={carrierText(overview.data)}
          footnote={
            latestBuild
              ? akMT('rasp.apps.overview.carrierFromBuild')
              : akMT('rasp.apps.overview.carrierNoBuild')
          }
        />

        <RaspStatTile
          label={akMT('rasp.apps.overview.detections')}
          value={formatRaspCount(metrics.acceptedDetections)}
          footnote={akMT('rasp.apps.overview.detectionsWindow', {
            count: metrics.uniqueInstalls,
            from: metrics.from,
            to: metrics.to,
          })}
        />

        <RaspStatTile
          label={akMT('rasp.apps.overview.deniedEffects')}
          value={formatRaspMetric(
            metrics.observedDeniedEffects,
            akMT('rasp.apps.overview.notMeasured')
          )}
          footnote={akMT('rasp.common.effectNeverClaimed')}
        />

        <RaspStatTile
          label={akMT('rasp.apps.overview.licence')}
          value={`${licence.state} · ${licence.operationVerdict}`}
          footnote={
            <RaspStatusChip
              status={licenceStatus(licence)}
              label={akMT('rasp.apps.overview.licenceAsOf', { time: licence.asOf.slice(11, 19) })}
            />
          }
        />
      </RaspStatTiles>

      <LatestBuildAndPolicy overview={overview.data} />
    </div>
  );
}
