import { useMutation } from '@tanstack/react-query';
import type { MouseEvent } from 'react';

import { useNormalizedRecordCache } from '@irene/api/normalization';
import { KnoxiqService } from '@irene/api/services/knoxiq';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { openThroughHost, requestHostNavigation } from '@irene/ember-bridge/host-navigation';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkProjectCard } from '@irene/ui/ak-project-card';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { akNotify } from '@irene/ui/notify';
import type { ApiProject } from '@irene/api/services/project';

import {
  getKnoxIqScanProgress,
  isErroredKnoxIqScan,
  isLegacyKnoxIqScan,
  offersKnoxIqScan,
  useProject,
  type KnoxIqScanProgress,
} from '@/relations/project';

import { severityCounts } from '@/features/projects/pages/project-list/components/severity';

import { ProjectActionsMenu } from '../project-actions-menu';
import { SeverityChart } from '../severity-chart';
import { KnoxIqCardDetails } from './details';
import { ExploitabilitySection } from './exploitability-section';
import { KnoxIqCardHeader } from './header';
import { ScanStatuses } from './scan-statuses';
import { SeveritySection } from './severity-section';

/*
  The strip across the top of the card, which says how far KnoxIQ has got with
  the file. It carries the card's top corners, and the card itself rounds only
  its foot, so the two curves do not sit one inside the other.
*/
const ACCENT_CLASS: Record<KnoxIqScanProgress, string> = {
  legacy: cn('bg-knoxiq-legacy'),
  pending: cn('bg-knoxiq-pending'),
  done: cn('bg-knoxiq-done'),
};

interface KnoxIqProjectCardProps {
  project: ApiProject;
}

/**
 * One project in the card listing, for an organization that has KnoxIQ.
 *
 * A file KnoxIQ has graded reads as how exploitable its findings are and how
 * severe they are; a file scanned before KnoxIQ has no grading, so it keeps the
 * findings ring of the card KnoxIQ replaces. The strip across the top says
 * which of the two it is, and whether a grading is still to come.
 *
 * The card draws no border and a larger radius than the card it replaces, which
 * is how irene sets the two apart.
 */
export function KnoxIqProjectCard({ project }: Readonly<KnoxIqProjectCardProps>) {
  const records = useNormalizedRecordCache();

  const { lastFile, risk, isPending, exploitability, showsUnknownAnalysis } = useProject(project, {
    risk: true,
    exploitability: true,
  });

  const fileSeverityCounts = severityCounts(risk, showsUnknownAnalysis);
  const scanDetailsAddress = `/dashboard/file/${lastFile?.id}`;
  const isLegacy = lastFile === undefined || isLegacyKnoxIqScan(lastFile);
  const scanProgress = getKnoxIqScanProgress(lastFile);

  // A failed grading takes the place of the control to start one, as irene's header does.
  const hasFailedScan = lastFile !== undefined && isErroredKnoxIqScan(lastFile);

  /*
    The accepted request is written into the file the row holds, because the
    server reports a grading's progress but not its start: without this the
    control to start one stays up until the grading finishes. How far it gets
    from there arrives as a `file` record over the websocket.

    The reader is then taken to the file, which is where the grading is
    reported. It waits for the request to be accepted so a refusal is read on
    the listing rather than lost to the navigation.
  */
  const triggerKnoxIqScan = useMutation({
    mutationFn: () => KnoxiqService.triggerScan(lastFile?.id ?? ''),

    onSuccess: () => {
      if (lastFile !== undefined) {
        records.write('file', { id: lastFile.id, knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.PENDING });
      }

      requestHostNavigation(scanDetailsAddress);
    },

    onError: (error: unknown) => {
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    },
  });

  // The card is a link to the file, so the control inside it must not follow that link.
  const startKnoxIqScan = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    triggerKnoxIqScan.mutate();
  };

  return (
    <AkProjectCard
      href={scanDetailsAddress}
      className="rounded-b-2xl border-0"
      onClick={openThroughHost(scanDetailsAddress)}
      data-test-knoxiq-project-card={project.id}
    >
      <div
        className={cn('h-1.25 w-full shrink-0 rounded-t-2xl', ACCENT_CLASS[scanProgress])}
        data-test-knoxiq-card-accent={scanProgress}
      />

      <KnoxIqCardHeader
        lastFile={lastFile}
        packageName={project.package_name}
        action={
          <div className="flex items-center justify-end gap-1.75">
            {hasFailedScan && (
              <AkTooltip
                arrow
                side="top"
                className="w-80 whitespace-normal p-1.75"
                title={akMT('knoxIq.statusCard.failedSubtitle')}
              >
                <div
                  className="rounded-lg bg-danger-surface px-2.5 py-1.5 text-danger"
                  data-test-knoxiq-status-chip="failed"
                >
                  <AkTypography tag="span" variant="body2" fontWeight="medium" color="inherit">
                    {akMT('knoxIq.statusChip.failed')}
                  </AkTypography>
                </div>
              </AkTooltip>
            )}

            {!hasFailedScan && offersKnoxIqScan(lastFile) && (
              <AkButton
                size="sm"
                className="
                  min-w-auto rounded-full bg-knoxiq-run whitespace-nowrap text-knoxiq-done
                  hover:bg-knoxiq-run hover:opacity-85
                "
                leftIcon={
                  <AkIcon name="material-symbols:auto-awesome" className="size-[15.75px]" />
                }
                loading={triggerKnoxIqScan.isPending}
                onClick={startKnoxIqScan}
                data-test-knoxiq-run-scan
              >
                {akMT('knoxIq.runKnoxIq')}
              </AkButton>
            )}

            <ProjectActionsMenu project={project} />
          </div>
        }
      />

      <KnoxIqCardDetails project={project} lastFile={lastFile} />

      <ScanStatuses project={project} lastFile={lastFile} />

      {isLegacy ? (
        <div className="flex min-h-78 w-full flex-1 items-center justify-around p-5.25">
          <SeverityChart
            counts={fileSeverityCounts}
            overriddenPassedCount={risk?.overridden_passed_risk_count ?? 0}
            isPending={isPending}
          />
        </div>
      ) : (
        <div className="flex w-full flex-col gap-5.25 p-5.25">
          <ExploitabilitySection exploitability={exploitability} />

          <SeveritySection
            counts={fileSeverityCounts}
            overriddenPassedCount={risk?.overridden_passed_risk_count ?? 0}
            isPending={isPending}
          />
        </div>
      )}
    </AkProjectCard>
  );
}
