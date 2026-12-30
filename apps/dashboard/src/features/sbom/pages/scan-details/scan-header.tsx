import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProject } from '@irene/api/services/project';
import type { SbomFile, SbomProject } from '@irene/api/services/sbom';

import { SbomAppLogo } from '@/features/sbom/components/app-logo';
import { SbomAppPlatform } from '@/features/sbom/components/app-platform';
import { SbomAnchor } from '@/features/sbom/components/sbom-anchor';
import { SbomSummaryHeader } from '@/features/sbom/components/summary-header';
import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { isSbomFileCompleted } from '@/relations/sbom';

import { SbomFileScanSummary } from './file-scan-summary';

/** Props for the `SbomScanHeader` component. */
interface SbomScanHeaderProps {
  project: SbomProject;
  /** The app the project belongs to, once it has been read. */
  app?: ApiProject;
  file: SbomFile;
  onViewReport: () => void;
}

/**
 * The scan's app, the way to its past analyses, its report once completed and,
 * behind the arrow, what is known of the file that was scanned.
 *
 * @param props.project - The SBOM project.
 * @param props.app - The app, for its package name, icon and platform.
 * @param props.file - The scan.
 * @param props.onViewReport - Called when "view report" is pressed.
 */
export function SbomScanHeader({
  project,
  app,
  file,
  onViewReport,
}: Readonly<SbomScanHeaderProps>) {
  const navigation = useSbomNavigation();

  return (
    <SbomSummaryHeader
      summary={
        <div className="flex items-center gap-2.75">
          <SbomAppLogo project={project} lastFile={app?.last_file} />

          <AkTypography variant="h6" data-test-sbom-scan-package-name>
            {app?.package_name ?? project.packageName}
          </AkTypography>

          {file.isStale && (
            <AkTooltip title={akMT('sbomModule.staleFileTooltip')} arrow side="bottom">
              <button
                type="button"
                aria-label={akMT('sbomModule.staleFileTooltip')}
                className="flex"
                data-test-sbom-scan-stale-icon
              >
                <AkIcon name="mdi:clock-alert-outline" className="size-4 text-warning" />
              </button>
            </AkTooltip>
          )}

          <SbomAppPlatform platform={project.platform ?? app?.platform} />
        </div>
      }
      actions={
        <div className="flex items-stretch gap-1.75">
          <SbomAnchor
            href={navigation.hrefOf({ page: 'appScans', projectId: project.id })}
            onOpen={() => navigation.open({ page: 'appScans', projectId: project.id })}
            className="
              flex items-center rounded-xs border border-border px-2.5 py-1.5 whitespace-nowrap
              hover:inset-ring-1 hover:inset-ring-border
            "
            data-test-sbom-scan-past-analyses
          >
            {akMT('sbomModule.pastSbomAnalyses')}
          </SbomAnchor>

          {isSbomFileCompleted(file) && (
            <AkButton onClick={onViewReport} data-test-sbom-scan-view-report>
              {akMT('sbomModule.viewReport')}
            </AkButton>
          )}
        </div>
      }
      collapsible={<SbomFileScanSummary file={file} />}
    />
  );
}
