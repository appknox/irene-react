import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomFile, SbomProject } from '@irene/api/services/sbom';

import { SbomScanReportAppDetails } from './app-details';
import { SbomReportList } from './report-list';

/** Props for the `SbomScanReportDrawer` component. */
interface SbomScanReportDrawerProps {
  /** The scan to list reports of; the drawer is open while there is one. */
  file: SbomFile | null;
  /** The app the scan belongs to, drawn at the top when `showAppDetails` is set. */
  project?: SbomProject;
  showAppDetails?: boolean;
  onClose: () => void;
}

/**
 * The reports of one SBOM scan, in a drawer on the right: generate them, watch
 * them build, download them and copy their password.
 *
 * @param props.file - The scan whose reports are shown; `null` keeps the drawer closed.
 * @param props.project - The app the scan belongs to.
 * @param props.showAppDetails - Introduces the app above the list, in place of the plain description.
 * @param props.onClose - Called when the drawer asks to close.
 */
export function SbomScanReportDrawer({
  file,
  project,
  showAppDetails = false,
  onClose,
}: Readonly<SbomScanReportDrawerProps>) {
  /* The last scan stays drawn while the drawer slides out after `file` becomes null. */
  const [shown, setShown] = useState({ file, project });

  if (file !== null && (shown.file !== file || shown.project !== project)) {
    setShown({ file, project });
  }

  return (
    <AkDrawer open={file !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-105" aria-describedby={undefined} data-test-sbom-report-drawer>
        <AkDrawerHeader title={akMT('sbomModule.scanReports')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          {showAppDetails ? (
            <div className="py-3.5">
              <SbomScanReportAppDetails project={shown.project} />
            </div>
          ) : (
            <div data-test-sbom-report-drawer-description>
              <AkTypography className="px-5.25 py-3.5">
                {akMT('sbomModule.sbomDownloadReportDescription')}
              </AkTypography>

              <AkDivider color="dark" />
            </div>
          )}

          {shown.file && <SbomReportList fileId={shown.file.id} />}
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
