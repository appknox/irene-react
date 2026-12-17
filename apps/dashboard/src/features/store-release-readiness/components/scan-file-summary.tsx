import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { StoreReleaseReadinessScan } from '@irene/api/services/store-release-readiness';

import {
  formatScanDate,
  scanPlatformIcon,
  scanStatusMeta,
} from '@/features/store-release-readiness/utils/scan';

import { AppIcon } from '@/features/store-release-readiness/components/app-icon';
import { ReportDrawer } from '@/features/store-release-readiness/components/report-drawer';
import { fileOptions } from '@/features/store-release-readiness/queries/store-release-readiness';

const STATUS = ENUMS.STORE_RELEASE_SCAN_STATUS;

/**
 * The app a scan was run on: its icon, name and package, the file scanned, its
 * platform and the scan's status. Expanding it shows the build's version,
 * version code and when it was last scanned. "View report" shows once the scan
 * has finished, wholly or in part.
 *
 * @param props.scan - The scan.
 */
export function ScanFileSummary({ scan }: Readonly<{ scan: StoreReleaseReadinessScan }>) {
  const [expanded, setExpanded] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);

  const file = useQuery(fileOptions(scan.fileId));
  const status = scanStatusMeta(scan.status, 'summary');
  const displayName = scan.fileName || scan.packageName || '';
  const showReportButton = scan.status === STATUS.COMPLETED || scan.status === STATUS.PARTIAL;
  const toggleLabel = expanded ? akMT('showLess') : akMT('showMore');

  const details = [
    { label: akMT('version'), value: file.data?.version },
    { label: akMT('versionCodeTitleCase'), value: file.data?.versionCode },
    {
      label: akMT('storeReleaseReadiness.scanDetailLastScannedOn'),
      value: formatScanDate(scan.completedAt ?? scan.createdAt),
    },
  ];

  return (
    <div className="box-border w-full rounded-xs border border-border bg-background">
      <div className="flex items-center justify-between p-3.5 shadow-3">
        <div className="flex items-center gap-2.75">
          <AppIcon
            src={scan.iconUrl.trim()}
            name={displayName}
            alt={akMT('storeReleaseReadiness.appLogoAlt', { name: displayName })}
          />

          <div className="flex flex-col gap-1">
            <AkTypography
              variant="subtitle1"
              tag="h1"
              data-test-store-release-readiness-scan-summary-app-name
            >
              {displayName}
            </AkTypography>

            <AkTypography
              color="textSecondary"
              data-test-store-release-readiness-scan-summary-package-name
            >
              {scan.packageName || ''}
            </AkTypography>
          </div>
        </div>

        {showReportButton && (
          <div className="flex items-center gap-1.75">
            <AkButton
              className="pr-3"
              leftIcon={<AkIcon name="material-symbols:description-outline" />}
              onClick={() => setReportOpen(true)}
              data-test-store-release-readiness-scan-summary-view-report-button
            >
              {akMT('viewReport')}
            </AkButton>
          </div>
        )}
      </div>

      <AkDivider color="dark" />

      <div className="px-3.5">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center py-2.75">
            <div className="flex items-center">
              <AkIconButton
                size="small"
                aria-label={toggleLabel}
                aria-expanded={expanded}
                onClick={() => setExpanded((open) => !open)}
                data-test-store-release-readiness-scan-summary-expand-button
              >
                <AkIcon
                  name={
                    expanded ? 'material-symbols:arrow-drop-up' : 'material-symbols:arrow-drop-down'
                  }
                  className="size-5.25"
                />
              </AkIconButton>

              <AkTypography variant="subtitle1">{akMT('fileID')} -</AkTypography>

              <div className="ml-1.25 flex">
                <AkTypography
                  variant="subtitle1"
                  data-test-store-release-readiness-scan-summary-release-id
                >
                  {scan.fileId}
                </AkTypography>
              </div>
            </div>

            <AkDivider direction="vertical" className="mx-1.75 h-6.5" />

            <div
              className="flex items-center justify-center"
              data-test-store-release-readiness-scan-summary-platform-box
            >
              <AkPlatformIcon platform={scanPlatformIcon(scan.platform)} className="size-4" />
            </div>
          </div>

          <div
            className="flex items-center gap-1"
            data-test-store-release-readiness-scan-summary-analysis-status
          >
            {scan.status === STATUS.IN_PROGRESS ? (
              <AkSpinner
                className="size-4 text-primary"
                data-test-store-release-readiness-scan-summary-status-loader
              />
            ) : (
              <AkIcon
                name={status.icon}
                className={cn('size-4', status.colour)}
                data-test-store-release-readiness-scan-summary-status-icon
              />
            )}

            <AkTypography variant="body2">{akMT(status.labelKey)}</AkTypography>
          </div>
        </div>

        {expanded &&
          details.map((detail) => (
            <Fragment key={detail.label}>
              <AkDivider />

              <div
                className="flex py-2.75"
                data-test-store-release-readiness-scan-summary-detail-row
              >
                <AkTypography
                  color="textSecondary"
                  className="w-40 shrink-0"
                  data-test-store-release-readiness-scan-summary-detail-label
                >
                  {detail.label}
                </AkTypography>

                <AkTypography
                  variant="h6"
                  data-test-store-release-readiness-scan-summary-detail-value
                >
                  {detail.value}
                </AkTypography>
              </div>
            </Fragment>
          ))}

        {expanded && <AkDivider />}
      </div>

      {showReportButton && (
        <ReportDrawer fileId={scan.fileId} open={reportOpen} onOpenChange={setReportOpen} />
      )}
    </div>
  );
}
