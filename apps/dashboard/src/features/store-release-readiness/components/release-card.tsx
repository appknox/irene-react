import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { StoreReleaseReadinessScan } from '@irene/api/services/store-release-readiness';

import {
  formatScanDate,
  scanPlatformIcon,
  scanStatusMeta,
  summaryLoading,
  summaryRowLoading,
  verdictMeta,
} from '@/features/store-release-readiness/utils/scan';

import { AppIcon } from '@/features/store-release-readiness/components/app-icon';
import { SummaryProgressBar } from '@/features/store-release-readiness/components/summary-progress-bar';
import { SummaryStatusList } from '@/features/store-release-readiness/components/summary-status-list';
import { VerdictNote } from '@/features/store-release-readiness/components/verdict-note';

/**
 * One scan on the list: its verdict and status, the app it was run on, and a
 * summary of its checks.
 *
 * @param props.scan - The scan.
 */
export function ReleaseCard({ scan }: Readonly<{ scan: StoreReleaseReadinessScan }>) {
  const verdict = verdictMeta(scan.verdict);
  const status = scanStatusMeta(scan.status, 'card');
  const isRunning = scan.status === ENUMS.STORE_RELEASE_SCAN_STATUS.IN_PROGRESS;
  const rowsLoading = summaryRowLoading(scan);

  return (
    <div
      className="box-border h-full overflow-hidden rounded-xs border border-border bg-background"
      data-test-store-release-readiness-card
      data-test-store-release-readiness-card-id={scan.id}
    >
      <div className="flex w-full items-center justify-between bg-neutral-100 p-4">
        <VerdictNote enabled={verdict.hasVerdictNote}>
          <AkChip
            variant="semi-filled"
            size="small"
            color="default"
            label={scan.verdictDisplay}
            tabIndex={verdict.hasVerdictNote ? 0 : undefined}
            className={cn(
              'outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              verdict.chipClassName
            )}
            icon={
              verdict.SmallTower ? (
                <verdict.SmallTower data-test-store-release-readiness-risk-chip-icon aria-hidden />
              ) : (
                <AkIcon
                  name="material-symbols:content-paste-search"
                  className="size-4"
                  data-test-store-release-readiness-risk-chip-icon
                />
              )
            }
            data-test-store-release-readiness-risk-chip
            data-test-store-release-readiness-verdict-note={verdict.hasVerdictNote || undefined}
          />
        </VerdictNote>

        <div className="flex items-center gap-1" data-test-store-release-readiness-header-status>
          {isRunning ? (
            <AkSpinner
              className="size-4 text-primary"
              data-test-store-release-readiness-header-loader
            />
          ) : (
            <AkIcon name={status.icon} className={cn('size-4', status.colour)} />
          )}

          <AkTypography variant="body2">{akMT(status.labelKey)}</AkTypography>
        </div>
      </div>

      <div className="box-border flex w-full flex-col items-start px-4 pt-2.75 pb-4">
        <AppIcon
          src={scan.iconUrl}
          alt={scan.fileName}
          size="medium"
          rounded
          data-test-store-release-readiness-app-logo
        />

        <div className="mt-3 flex w-full flex-col" data-test-store-release-readiness-app-name>
          <AkTypography
            variant="subtitle1"
            tag="h2"
            fontWeight="medium"
            className="wrap-break-word"
          >
            {scan.fileName}
          </AkTypography>
        </div>

        <div
          className="flex w-full min-w-0 items-center justify-between"
          data-test-store-release-readiness-package-date-row
        >
          <div className="min-w-0 flex-1 overflow-hidden">
            <AkTypography
              variant="body2"
              color="textSecondary"
              noWrap
              className="block w-full"
              data-test-store-release-readiness-package-name
            >
              {scan.packageName}
            </AkTypography>
          </div>

          <div
            className="flex items-center gap-1"
            data-test-store-release-readiness-package-date-meta
          >
            <div
              className="
                box-border inline-flex size-5.5 shrink-0 items-center justify-center rounded-xs
                border border-border bg-background-subtle
              "
              data-test-store-release-readiness-platform-box
            >
              <AkPlatformIcon
                platform={scanPlatformIcon(scan.platform)}
                className="size-4"
                data-test-store-release-readiness-platform-icon
              />
            </div>

            <div
              className="
                box-border inline-flex h-5.5 items-center justify-center gap-1 rounded-xs border
                border-border bg-background-subtle px-2
              "
              data-test-store-release-readiness-release-date
            >
              <AkIcon name="material-symbols:event" className="size-4 text-foreground" />

              <AkTypography variant="body2" className="text-foreground">
                {formatScanDate(scan.createdAt)}
              </AkTypography>
            </div>
          </div>
        </div>

        <AkDivider
          color="dark"
          className="mt-4 mb-2"
          data-test-store-release-readiness-summary-divider
        />

        <AkTypography
          fontWeight="medium"
          className="tracking-wider"
          data-test-store-release-readiness-summary-heading
        >
          {akMT('storeReleaseReadiness.summarySectionHeading')}
        </AkTypography>

        <div className="mt-2 w-full">
          <SummaryProgressBar
            failed={scan.failedCount}
            passed={scan.passedCount}
            untested={scan.untestedCount}
            isLoading={summaryLoading(scan)}
          />
        </div>

        <SummaryStatusList
          failed={scan.failedCount}
          blocker={scan.blockerCount}
          warning={scan.warningCount}
          passed={scan.passedCount}
          untested={scan.untestedCount}
          overridden={scan.overriddenCount}
          passedValueLoading={rowsLoading}
          untestedValueLoading={rowsLoading}
        />
      </div>
    </div>
  );
}
