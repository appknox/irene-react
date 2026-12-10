import { Fragment } from 'react';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuSeparator, AkMenuTrigger } from '@irene/ui/ak-menu';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiPrivacyProject } from '@irene/api/services/privacy';

import { useRowActions } from './row-actions-context';

interface RowActionsProps {
  privacyProject: ApiPrivacyProject;
}

/**
 * What a row can be done with: its scan, and its report once there is one.
 *
 * The scan details are still the other app's screen, so they open by address in
 * a new tab rather than through the router.
 *
 * @param props.privacyProject - The row the menu belongs to.
 */
export function RowActions({ privacyProject }: Readonly<RowActionsProps>) {
  const { onViewReport } = useRowActions();

  const isCompleted =
    privacyProject.latest_file_privacy_analysis_status === ENUMS.PM_STATUS.COMPLETED;

  return (
    <AkMenu>
      <AkMenuTrigger asChild>
        <AkIconButton aria-label={akMT('actions')} data-test-privacy-row-actions>
          <AkIcon name="material-symbols:more-vert" />
        </AkIconButton>
      </AkMenuTrigger>

      {/* As wide as what it holds, from 100px, which is how irene draws a menu. */}
      <AkMenuContent arrow align="start" className="min-w-25 rounded-xs py-0">
        <AkMenuItem asChild className="gap-1.75">
          <a
            href={`/file/${privacyProject.latest_file}`}
            target="_blank"
            rel="noopener noreferrer"
            data-test-privacy-view-scan-details
          >
            <AkIcon name="material-symbols:open-in-new" className="size-4.5" />

            <AkTypography tag="span" color="inherit" noWrap>
              {akMT('privacyModule.viewScanDetails')}
            </AkTypography>
          </a>
        </AkMenuItem>

        {isCompleted && (
          <Fragment>
            <AkMenuSeparator className="my-0" />

            <AkMenuItem
              onSelect={() => onViewReport(privacyProject)}
              className="gap-1.75"
              data-test-privacy-view-report
            >
              <AkIcon name="material-symbols:description-outline" className="size-4.5" />

              <AkTypography tag="span" color="inherit" noWrap>
                {akMT('viewReport')}
              </AkTypography>
            </AkMenuItem>
          </Fragment>
        )}
      </AkMenuContent>
    </AkMenu>
  );
}
