import { Fragment, type ReactNode } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { akLinkVariants } from '@irene/ui/ak-link/variants';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomFile } from '@irene/api/services/sbom';

import { SbomAnchor } from '@/features/sbom/components/sbom-anchor';
import { SbomScanStatus } from '@/features/sbom/components/scan-status';
import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { isSbomFileCompleted, useSbomFile } from '@/relations/sbom';

/** One labelled value of the summary. */
function SummaryRow({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex py-1.75" data-test-sbom-scan-summary-row={label}>
      <AkTypography color="textSecondary" className="w-45">
        {label}
      </AkTypography>

      {children}
    </div>
  );
}

/** A plain value of the summary. */
const SummaryValue = ({ children }: Readonly<{ children?: ReactNode }>) => (
  <AkTypography variant="h6" data-test-sbom-scan-summary-value>
    {children}
  </AkTypography>
);

/**
 * What is known of the file a scan ran against: its status and generated date
 * once completed, its version and version code, and a link to the file.
 *
 * @param props.file - The scan.
 */
export function SbomFileScanSummary({ file }: Readonly<{ file: SbomFile }>) {
  const navigation = useSbomNavigation();
  const { build } = useSbomFile(file, { build: true });
  const fileTarget = { page: 'file', fileId: file.fileId } as const;

  return (
    <div className="flex flex-col" data-test-sbom-scan-summary>
      {isSbomFileCompleted(file) && (
        <Fragment>
          <SummaryRow label={akMT('status')}>
            <SbomScanStatus file={file} />
          </SummaryRow>

          <AkDivider />

          <SummaryRow label={akMT('sbomModule.generatedDate')}>
            <SummaryValue>{formatDateTime(file.completedAt, 'monthDayYear')}</SummaryValue>
          </SummaryRow>

          <AkDivider />
        </Fragment>
      )}

      <SummaryRow label={akMT('version')}>
        <SummaryValue>{build?.version}</SummaryValue>
      </SummaryRow>

      <AkDivider />

      <SummaryRow label={akMT('sbomModule.versionCode')}>
        <SummaryValue>{build?.versionCode}</SummaryValue>
      </SummaryRow>

      <AkDivider />

      <SummaryRow label={akMT('file')}>
        <SbomAnchor
          href={navigation.hrefOf(fileTarget)}
          onOpen={() => navigation.open(fileTarget)}
          className={akLinkVariants({ color: 'primary', underline: 'always' })}
          data-test-sbom-scan-file-link
        >
          <AkTypography tag="span" variant="h6" color="inherit">
            {file.fileId}
          </AkTypography>
        </SbomAnchor>
      </SummaryRow>
    </div>
  );
}
