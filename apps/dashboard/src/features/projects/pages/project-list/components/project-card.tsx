import {
  AkProjectCard,
  AkProjectCardHeader,
  AkProjectCardRow,
  AkProjectCardScanStatus,
  AkProjectCardSection,
  AkProjectCardTags,
} from '@irene/ui/ak-project-card';

import { openThroughHost } from '@irene/ember-bridge/host-navigation';
import { DateTimeFormat, formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import type { ApiProject } from '@irene/api/services/project';

import {
  manualScanState,
  scanState,
} from '@/features/projects/pages/project-list/components/scan-state';

import { severityCounts } from '@/features/projects/pages/project-list/components/severity';
import { isManualScanAvailable, useProject } from '@/relations/project';

import { ProjectActionsMenu } from './project-actions-menu';
import { ProjectCardDetails } from './project-card-details';
import { SeverityChart } from './severity-chart';

/**
 * One project in the card listing: its most recent upload, how far its scans
 * have got, its findings and its tags.
 *
 * The whole card is a link to the file, so the keyboard reaches it as the
 * pointer does; the action menu inside it stops the click from following that
 * link.
 */
export function ProjectCard({ project }: Readonly<{ project: ApiProject }>) {
  const { lastFile, risk, isPending, showsUnknownAnalysis } = useProject(project, { risk: true });
  const counts = severityCounts(risk, showsUnknownAnalysis);
  const address = `/dashboard/file/${lastFile?.id}`;

  const scans = [
    { key: 'static', label: akMT('static'), state: scanState(lastFile?.is_static_done) },
    { key: 'dynamic', label: akMT('dynamic'), state: scanState(lastFile?.is_dynamic_done) },
    { key: 'api', label: akMT('api'), state: scanState(lastFile?.is_api_done) },
  ];

  return (
    <AkProjectCard
      href={address}
      onClick={openThroughHost(address)}
      data-test-project-card={project.id}
    >
      <AkProjectCardHeader
        iconUrl={lastFile?.icon_url ?? ''}
        title={lastFile?.name}
        subtitle={project.package_name}
        subtitleTitle={project.package_name}
        action={<ProjectActionsMenu project={project} />}
      />

      <ProjectCardDetails
        lastFile={lastFile}
        platform={<AkPlatformIcon platform={project.platform} />}
      />

      <AkProjectCardRow className="px-4.25">
        <div className="flex items-center gap-1.75">
          {scans.map((scan) => (
            <AkProjectCardScanStatus key={scan.key} label={scan.label} state={scan.state} />
          ))}

          {isManualScanAvailable(project) && (
            <AkProjectCardScanStatus label={akMT('manual')} state={manualScanState(lastFile)} />
          )}
        </div>

        <AkTooltip
          side="bottom"
          arrow
          title={formatDateTime(lastFile?.created_on, DateTimeFormat.llll)}
        >
          <AkIcon name="material-symbols:event" className="size-5.25 text-foreground" />
        </AkTooltip>
      </AkProjectCardRow>

      <AkProjectCardSection className="flex flex-1 items-center">
        <SeverityChart
          counts={counts}
          overriddenPassedCount={risk?.overridden_passed_risk_count ?? 0}
          isPending={isPending}
        />
      </AkProjectCardSection>

      <AkProjectCardTags
        label={akMT('tags')}
        tags={lastFile?.tags ?? []}
        emptyMessage={akMT('fileCompare.noTagsMessage')}
      />
    </AkProjectCard>
  );
}
