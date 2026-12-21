import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomProject } from '@irene/api/services/sbom';

import { SbomAppLogo } from '@/features/sbom/components/app-logo';
import { SbomAppPlatform } from '@/features/sbom/components/app-platform';
import { useSbomProject } from '@/relations/sbom';

/**
 * The app a report drawer is about: its logo, platform, name and package, and
 * what the drawer is for.
 *
 * The name is the app's last uploaded file's, and the platform falls back to
 * the app's own when the SBOM project has none, as irene's does.
 *
 * @param props.project - The SBOM project the scan belongs to.
 */
export function SbomScanReportAppDetails({ project }: Readonly<{ project?: SbomProject }>) {
  const { app } = useSbomProject(project, { app: true });

  return (
    <div
      className="flex flex-col gap-2.63 px-5.25 pt-1.75 pb-5.25 shadow-3"
      data-test-sbom-report-drawer-app-details
    >
      <div className="flex gap-2.63">
        <SbomAppLogo project={project} lastFile={app?.last_file} />

        <SbomAppPlatform platform={project?.platform ?? app?.platform} bordered />
      </div>

      <div className="flex flex-col gap-0.88">
        <AkTypography variant="h5" data-test-sbom-report-drawer-app-name>
          {app?.last_file?.name}
        </AkTypography>

        <AkTypography variant="h6" color="textSecondary" data-test-sbom-report-drawer-app-package>
          {app?.package_name}
        </AkTypography>
      </div>

      <AkTypography data-test-sbom-report-drawer-description>
        {akMT('sbomModule.sbomDownloadReportDescription')}
      </AkTypography>
    </div>
  );
}
