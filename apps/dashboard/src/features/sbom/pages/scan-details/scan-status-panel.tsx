import { SBOM_SCAN_STATUS, type SbomFile } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import InProgress from '@irene/ui/svgs/in-progress.svg?react';
import NoResult from '@irene/ui/svgs/no-result.svg?react';

import { hasReachabilityScan } from '@/relations/sbom';

import { SbomScanStageChip } from './scan-stage-chip';

/**
 * Stands in for the components of a scan that has not completed: that it is in
 * progress or that it failed, and how far each of its stages has got.
 *
 * @param props.file - The scan.
 */
export function SbomScanStatusPanel({ file }: Readonly<{ file: SbomFile }>) {
  const isFailed = file.status === SBOM_SCAN_STATUS.FAILED;

  const textKey = isFailed ? 'sbomModule.sbomScanStatusError' : 'sbomModule.sbomScanStatusProgress';

  return (
    <div
      className="
        mt-3.5 flex h-125 flex-col items-center justify-center rounded-xs border border-border
        bg-background
      "
      data-test-sbom-scan-status-panel={isFailed ? 'failed' : 'in-progress'}
    >
      {isFailed ? <NoResult aria-hidden /> : <InProgress aria-hidden />}

      <div className="mt-8.75 flex flex-col items-center gap-1.75">
        <AkTypography variant="h5" data-test-sbom-scan-status-title>
          {akMT(`${textKey}.title`)}
        </AkTypography>

        <AkTypography
          color="textSecondary"
          className="w-[600px] max-w-full text-center"
          data-test-sbom-scan-status-description
        >
          {akMT(`${textKey}.description`)}
        </AkTypography>
      </div>

      <div className="mt-7 flex items-center gap-1.75">
        <SbomScanStageChip
          label={akMT('sbomModule.scanStages.composition')}
          status={file.compositionStatus}
        />

        <SbomScanStageChip
          label={akMT('sbomModule.scanStages.vulnerabilityScan')}
          status={file.status}
        />

        {hasReachabilityScan(file) && (
          <SbomScanStageChip
            label={akMT('sbomModule.reachability.title')}
            status={file.reachabilityStatus}
            error={file.reachabilityError}
          />
        )}
      </div>
    </div>
  );
}
