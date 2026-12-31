import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';

import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerContent,
  AkDrawerFooter,
  AkDrawerHeader,
} from '@irene/ui/ak-drawer';

import { RaspService, type ApiRaspBuildRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  raspBuildStatus,
  raspBuildStatusName,
  readRaspBuildReport,
} from '@/features/rasp/utils/builds';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { DetailsSection } from '@/features/rasp/pages/threats/components/details-parts';
import { raspBuildOptions } from '@/features/rasp/queries/apps';
import { raspRefusalText } from '@/features/rasp/utils/refusal';
import { saveAs } from '@/features/rasp/utils/save-as';

import { BuildOverhead } from './build-overhead';

/** How the build was made, as far as rasp-api records it. */
function buildFacts(build: ApiRaspBuildRow) {
  const none = akMT('rasp.common.none');

  return [
    {
      id: 'format',
      label: akMT('rasp.apps.builds.drawer.format'),
      value: build.kind.toUpperCase(),
    },
    { id: 'file', label: akMT('rasp.apps.builds.columns.file'), value: build.sourceName || none },
    {
      id: 'protectedVia',
      label: akMT('rasp.apps.detail.protectedVia'),
      value: akMT('rasp.apps.list.protectedVia.wrapper'),
    },
    {
      id: 'mode',
      label: akMT('rasp.apps.protect.mode'),
      value:
        build.protectionMode === 'protective'
          ? akMT('rasp.apps.protect.protective')
          : akMT('rasp.apps.protect.monitor'),
    },
    {
      id: 'profile',
      label: akMT('rasp.apps.detail.profile'),
      value: build.profile
        ? akMT('rasp.apps.protect.result.profileAt', {
            profile: build.profile,
            revision: build.profileRevision,
          })
        : none,
    },
    {
      id: 'createdBy',
      label: akMT('rasp.apps.builds.drawer.createdBy'),
      value: build.actor || none,
    },
    {
      id: 'createdOn',
      label: akMT('rasp.apps.builds.drawer.createdOn'),
      value: <RaspTimestamp iso={build.createdAt} withRelative={false} />,
    },
    {
      id: 'finishedOn',
      label: akMT('rasp.apps.builds.drawer.finishedOn'),
      value: <RaspTimestamp iso={build.finishedAt} withRelative={false} />,
    },
  ];
}

/** What was asked of the wrapper, and whether it did it. */
function WrapperReport({
  requested,
}: Readonly<{ requested: ReturnType<typeof readRaspBuildReport>['requested'] }>) {
  return (
    <DetailsSection title={akMT('rasp.apps.builds.drawer.applied')}>
      <ul className="flex flex-col divide-y divide-border">
        {requested.map(({ id, target, status, reason }) => (
          <li key={`${id} ${target}`} className="flex flex-col gap-1 py-2">
            <span className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate font-mono text-sm">
                {[id, target].filter(Boolean).join(' · ')}
              </span>

              <RaspStatusChip status={status === 'applied' ? 'ok' : 'warned'} label={status} />
            </span>

            {reason && (
              <AkTypography variant="body2" color="textSecondary" breakWord>
                {reason}
              </AkTypography>
            )}
          </li>
        ))}
      </ul>
    </DetailsSection>
  );
}

/** Everything known about one build, and its protected file to download. */
function BuildDetails({ build }: Readonly<{ build: ApiRaspBuildRow }>) {
  const organizationId = useRaspOrganizationId();
  const { requested, warnings } = readRaspBuildReport(build.report);
  const isGood = build.status === 'ok' || build.status === 'warn';

  const download = useMutation({
    mutationFn: () => RaspService.downloadBuildArtefact(organizationId, build.id),
    onSuccess: (binary) => saveAs(binary, build.outputName),
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  return (
    <>
      <AkDrawerBody className="flex flex-col gap-5">
        <div className="flex flex-col items-start gap-2">
          <AkTypography tag="h2" variant="h5" breakWord className="font-mono">
            {build.id}
          </AkTypography>

          <RaspStatusChip
            status={raspBuildStatus(build.status)}
            label={raspBuildStatusName(build.status)}
          />
        </div>

        {build.status === 'failed' && (
          <AkAlert variant="error">
            <AkAlertDescription>{akMT('rasp.apps.builds.drawer.discarded')}</AkAlertDescription>
          </AkAlert>
        )}

        {isGood &&
          warnings.map((warning) => (
            <AkAlert key={warning} variant="warning">
              <AkAlertDescription>{warning}</AkAlertDescription>
            </AkAlert>
          ))}

        <DetailsSection title={akMT('rasp.apps.builds.drawer.build')}>
          <RaspKeyValues rows={buildFacts(build)} />
        </DetailsSection>

        {isGood && (
          <DetailsSection title={akMT('rasp.apps.budget.title')}>
            <BuildOverhead build={build} />
          </DetailsSection>
        )}

        {requested.length > 0 && <WrapperReport requested={requested} />}

        {build.error && (
          <DetailsSection title={akMT('rasp.apps.builds.drawer.log')}>
            <pre
              className="
                max-h-80 overflow-auto rounded-md bg-divider p-3 font-mono text-sm wrap-anywhere
                whitespace-pre-wrap
              "
              data-test-rasp-build-log
            >
              {build.error}
            </pre>
          </DetailsSection>
        )}
      </AkDrawerBody>

      {isGood && build.outputName && (
        <AkDrawerFooter>
          <AkButton loading={download.isPending} onClick={() => download.mutate()}>
            <AkIcon name="material-symbols:download" />
            {akMT('rasp.apps.builds.drawer.download', { format: build.kind.toUpperCase() })}
          </AkButton>
        </AkDrawerFooter>
      )}
    </>
  );
}

/** Reads the build the drawer is open on, and again every second while it is made. */
function BuildRead({ id }: Readonly<{ id: string }>) {
  const build = useQuery(raspBuildOptions(useRaspOrganizationId(), id));

  if (build.data) {
    return <BuildDetails build={build.data} />;
  }

  return build.isError ? (
    <RaspErrorState error={build.error} onRetry={() => void build.refetch()} />
  ) : (
    <RaspLoadingState label={akMT('rasp.apps.builds.drawer.loading')} rows={8} />
  );
}

/** Props for `BuildDrawer`. */
interface BuildDrawerProps {
  id: string | undefined;
  onClose: () => void;
}

/**
 * One build in a drawer. Closing it returns the focus to what opened it.
 *
 * @param props.id - The build it is open on; closed without one.
 * @param props.onClose - Called when it is closed.
 */
export function BuildDrawer({ id, onClose }: Readonly<BuildDrawerProps>) {
  const opener = useRef<Element | null>(null);

  return (
    <AkDrawer open={Boolean(id)} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <AkDrawerContent
        className="w-130 max-w-full"
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(closing) => {
          closing.preventDefault();

          if (opener.current instanceof HTMLElement) {
            opener.current.focus();
          }
        }}
        data-test-rasp-build-drawer
      >
        <AkDrawerHeader title={akMT('rasp.apps.builds.drawer.title')} closeLabel={akMT('close')} />

        {id && <BuildRead key={id} id={id} />}
      </AkDrawerContent>
    </AkDrawer>
  );
}
