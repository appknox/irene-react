import { useMutation, useQuery } from '@tanstack/react-query';

import { RaspService, type ApiRaspBuildRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { RaspFreshness } from '@/features/rasp/components/rasp-freshness';
import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { isRaspBuildSettled } from '@/features/rasp/queries/apps';
import { raspProfilesOptions } from '@/features/rasp/queries/common';
import { isRaspBuildBehind, raspBuildStatus, raspStageStatus } from '@/features/rasp/utils/builds';
import { shortenRaspDigest } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/**
 * Saves a binary the browser holds under a name, as a download.
 *
 * @param binary - The bytes.
 * @param name - The file name to save it as.
 */
function saveAs(binary: Blob, name: string) {
  const url = URL.createObjectURL(binary);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * Says what the wrapper is doing when it reports no stages of its own.
 *
 * @param build - The build.
 * @returns The sentence for its state.
 */
function progressText({ status }: ApiRaspBuildRow) {
  if (status === 'ok' || status === 'warn') {
    return akMT('rasp.apps.protect.result.completed');
  }

  if (status === 'failed') {
    return akMT('rasp.apps.protect.result.failed');
  }

  return status === 'running'
    ? akMT('rasp.apps.protect.result.running')
    : akMT('rasp.apps.protect.result.queued');
}

/**
 * The build's stages, each with its state, or a sentence when it reports none.
 *
 * @param props.build - The build.
 */
function BuildStages({ build }: Readonly<{ build: ApiRaspBuildRow }>) {
  if (build.stages.length === 0) {
    return <AkTypography variant="body2">{progressText(build)}</AkTypography>;
  }

  return (
    <ol
      className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-3"
      data-test-rasp-build-stages
    >
      {build.stages.map((stage) => (
        <li
          key={stage.name}
          className="flex flex-col gap-1"
          data-test-rasp-build-stage={stage.name}
        >
          <AkTypography tag="span" variant="body2" color="textSecondary">
            {stage.name}
          </AkTypography>

          <RaspStatusChip status={raspStageStatus(stage.state)} label={stage.state} />
        </li>
      ))}
    </ol>
  );
}

/**
 * Where a build stands once it was started: its status and stages, read again
 * every second until the wrapper settles; its error if it failed; and once it
 * succeeded, the protected binary to download and its report to copy.
 *
 * A build pinned to an older revision of its profile than the profile now has
 * is marked behind: the later edit never rewrote this artefact.
 *
 * @param props.build - The build, as `raspBuildOptions` last read it.
 * @param props.updatedAt - When it was last read, in epoch milliseconds.
 */
export function RaspProtectBuildResult({
  build,
  updatedAt,
}: Readonly<{ build: ApiRaspBuildRow; updatedAt: number }>) {
  const organizationId = useRaspOrganizationId();
  const profiles = useQuery(raspProfilesOptions(organizationId));
  const isOk = build.status === 'ok' || build.status === 'warn';
  const profile = profiles.data?.find((candidate) => candidate.id === build.profileId);

  const download = useMutation({
    mutationFn: () => RaspService.downloadBuildArtefact(organizationId, build.id),
    onSuccess: (binary) => saveAs(binary, build.outputName),
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  const copyReport = async () => {
    await navigator.clipboard.writeText(JSON.stringify(build.report, null, 2));
    akNotify.success(akMT('rasp.apps.protect.result.reportCopied'));
  };

  return (
    <div className="flex flex-col gap-4" data-test-rasp-build-result>
      <RaspPanel
        title={akMT('rasp.apps.protect.result.title')}
        actions={
          <>
            {!isRaspBuildSettled(build) && <RaspFreshness updatedAt={updatedAt} />}
            <RaspStatusChip status={raspBuildStatus(build.status)} label={build.status} />
          </>
        }
      >
        <RaspPanelBody>
          <BuildStages build={build} />

          {build.error && (
            <AkTypography
              variant="body2"
              color="error"
              className="font-mono break-all"
              data-test-rasp-build-error
            >
              {build.error}
            </AkTypography>
          )}
        </RaspPanelBody>
      </RaspPanel>

      {isOk && (
        <AkAlert variant="info" data-test-rasp-build-ready>
          <AkAlertDescription>{akMT('rasp.apps.protect.result.ready')}</AkAlertDescription>
        </AkAlert>
      )}

      <RaspPanel title={akMT('rasp.apps.protect.result.detailsTitle')}>
        <RaspPanelBody>
          <RaspKeyValues
            rows={[
              {
                id: 'source',
                label: akMT('rasp.apps.protect.result.source'),
                value: `${build.sourceName} (${shortenRaspDigest(build.sourceSha256)})`,
              },
              {
                id: 'mode',
                label: akMT('rasp.apps.protect.mode'),
                value:
                  build.protectionMode === 'protective'
                    ? akMT('rasp.apps.protect.protective')
                    : akMT('rasp.apps.protect.monitor'),
              },
              ...(build.profile
                ? [
                    {
                      id: 'profile',
                      label: akMT('rasp.apps.protect.profile'),
                      value: (
                        <span className="flex flex-wrap items-center gap-2">
                          {akMT('rasp.apps.protect.result.profileAt', {
                            profile: build.profile,
                            revision: build.profileRevision,
                          })}

                          {isRaspBuildBehind(build.profileRevision, profile?.revision) && (
                            <RaspStatusChip
                              status="warned"
                              label={akMT('rasp.apps.protect.result.behind')}
                            />
                          )}
                        </span>
                      ),
                    },
                  ]
                : []),
              ...(build.outputName && build.outputSha256
                ? [
                    {
                      id: 'protected',
                      label: akMT('rasp.apps.protect.result.protected'),
                      value: `${build.outputName} (${shortenRaspDigest(build.outputSha256)})`,
                    },
                  ]
                : []),
              {
                id: 'report',
                label: akMT('rasp.apps.protect.result.report'),
                value: (
                  <RaspStatusChip
                    status={build.report ? 'ok' : 'off'}
                    label={
                      build.report
                        ? akMT('rasp.apps.protect.result.reportAttached')
                        : akMT('rasp.apps.protect.result.reportNone')
                    }
                  />
                ),
              },
              {
                id: 'finished',
                label: akMT('rasp.apps.protect.result.finished'),
                value: <RaspTimestamp iso={build.finishedAt} withRelative={false} />,
              },
            ]}
          />

          {(isOk || build.report) && (
            <div className="flex flex-wrap gap-2">
              {isOk && (
                <AkButton
                  loading={download.isPending}
                  onClick={() => download.mutate()}
                  data-test-rasp-build-download
                >
                  <AkIcon name="material-symbols:download" />
                  {akMT('rasp.apps.protect.result.download')}
                </AkButton>
              )}

              {build.report && (
                <AkButton
                  variant="outlined"
                  color="neutral"
                  onClick={() => void copyReport()}
                  data-test-rasp-build-copy-report
                >
                  <AkIcon name="material-symbols:content-copy" />
                  {akMT('rasp.apps.protect.result.copyReport')}
                </AkButton>
              )}
            </div>
          )}
        </RaspPanelBody>
      </RaspPanel>
    </div>
  );
}
