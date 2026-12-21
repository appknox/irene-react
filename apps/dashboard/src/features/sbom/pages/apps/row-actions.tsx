import { Fragment, type MouseEvent } from 'react';

import {
  AkMenu,
  AkMenuContent,
  AkMenuItem,
  AkMenuSeparator,
  AkMenuTrigger,
} from '@irene/ui/ak-menu';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomProject } from '@irene/api/services/sbom';

import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { hasSbomScan, isSbomScanCompleted } from '@/relations/sbom';

/** Props for the `SbomAppsRowActions` component. */
interface SbomAppsRowActionsProps {
  project: SbomProject;
  onViewReport: (project: SbomProject) => void;
}

/** Whether a click asks for the link to open where it is, rather than in a tab or window of its own. */
const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * What an app's row can be done with: its past analyses, and its latest scan's
 * report once that scan has completed.
 *
 * The menu is disabled while the app has no latest scan.
 *
 * @param props.project - The row the menu belongs to.
 * @param props.onViewReport - Called with the project when "view report" is chosen.
 */
export function SbomAppsRowActions({ project, onViewReport }: Readonly<SbomAppsRowActionsProps>) {
  const navigation = useSbomNavigation();
  const isCompleted = isSbomScanCompleted(project);
  const scansTarget = { page: 'appScans', projectId: project.id } as const;

  return (
    <AkMenu>
      <AkMenuTrigger asChild>
        <AkIconButton
          aria-label={akMT('actions')}
          disabled={!hasSbomScan(project)}
          data-test-sbom-apps-action-button
        >
          <AkIcon name="material-symbols:more-vert" />
        </AkIconButton>
      </AkMenuTrigger>

      <AkMenuContent arrow align="start" className="min-w-25 rounded-xs py-0">
        <AkMenuItem asChild className="gap-1.75">
          <a
            href={navigation.hrefOf(scansTarget)}
            onClick={(event) => {
              if (isPlainClick(event)) {
                event.preventDefault();
                navigation.open(scansTarget);
              }
            }}
            data-test-sbom-apps-action-menu-item="past-analyses"
          >
            <AkIcon name="material-symbols:view-list" className="size-4.5" />

            <AkTypography tag="span" color="inherit" noWrap>
              {akMT('sbomModule.pastSbomAnalyses')}
            </AkTypography>
          </a>
        </AkMenuItem>

        {isCompleted && (
          <Fragment>
            <AkMenuSeparator className="my-0" />

            <AkMenuItem
              onSelect={() => onViewReport(project)}
              className="gap-1.75"
              data-test-sbom-apps-action-menu-item="view-report"
            >
              <AkIcon name="material-symbols:description-outline" className="size-4.5" />

              <AkTypography tag="span" color="inherit" noWrap>
                {akMT('sbomModule.viewReport')}
              </AkTypography>
            </AkMenuItem>
          </Fragment>
        )}
      </AkMenuContent>
    </AkMenu>
  );
}
