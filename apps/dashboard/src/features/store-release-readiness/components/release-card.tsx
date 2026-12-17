import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';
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
import { ReleaseCardSummary } from '@/features/store-release-readiness/components/release-card-summary';
import { VerdictNote } from '@/features/store-release-readiness/components/verdict-note';

/**
 * One scan on the list: its verdict and status, the app it was run on, and a
 * compact breakdown of its checks.
 *
 * @param props.scan - The scan.
 */
export function ReleaseCard({ scan }: Readonly<{ scan: StoreReleaseReadinessScan }>) {
  const verdict = verdictMeta(scan.verdict);
  const status = scanStatusMeta(scan.status, 'card');
  const isRunning = scan.status === ENUMS.STORE_RELEASE_SCAN_STATUS.IN_PROGRESS;
  const releaseDate = formatScanDate(scan.createdAt);

  return (
    <div
      className="
        box-border flex h-full flex-col overflow-hidden rounded-xs border border-border
        bg-background
      "
      data-test-store-release-readiness-card
      data-test-store-release-readiness-card-id={scan.id}
    >
      <div className="flex w-full items-center justify-between gap-2 bg-neutral-100 p-4">
        <VerdictNote enabled={verdict.hasVerdictNote}>
          <AkChip
            variant="semi-filled"
            size="small"
            color="default"
            label={
              <span className="inline-flex items-center gap-1">
                {scan.verdictDisplay}

                {verdict.hasVerdictNote && (
                  <AkIcon
                    name="material-symbols:info-outline"
                    className="size-3"
                    data-test-store-release-readiness-verdict-note-icon
                  />
                )}
              </span>
            }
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

        <div
          className={cn('flex shrink-0 items-center gap-1', status.colour)}
          data-test-store-release-readiness-header-status
        >
          {isRunning ? (
            <AkSpinner
              className="size-3.5 text-primary"
              data-test-store-release-readiness-header-loader
            />
          ) : (
            <AkIcon name={status.icon} className="size-3.5" />
          )}

          <AkTypography variant="body2" fontWeight="medium" color="inherit">
            {akMT(status.labelKey)}
          </AkTypography>
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col px-4 pt-4 pb-5">
        <div
          className="flex w-full items-center gap-3"
          data-test-store-release-readiness-package-date-row
        >
          <AppIcon
            src={scan.iconUrl}
            alt={scan.fileName}
            size="large"
            rounded
            className="size-13 rounded-sm"
            data-test-store-release-readiness-app-logo
          />

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <AkTypography
              variant="subtitle1"
              tag="h2"
              fontWeight="medium"
              noWrap
              className="block"
              data-test-store-release-readiness-app-name
            >
              {scan.fileName}
            </AkTypography>

            <AkTypography
              variant="body2"
              color="textSecondary"
              noWrap
              className="block"
              data-test-store-release-readiness-package-name
            >
              {scan.packageName}
            </AkTypography>
          </div>

          <div
            className="flex shrink-0 items-center gap-2"
            data-test-store-release-readiness-package-date-meta
          >
            <div
              className="inline-flex size-8.5 items-center justify-center rounded-sm bg-neutral-100"
              data-test-store-release-readiness-platform-box
            >
              <AkPlatformIcon
                platform={scanPlatformIcon(scan.platform)}
                className="size-4.5"
                data-test-store-release-readiness-platform-icon
              />
            </div>

            {/* The date on hover or focus of its icon, as the projects' file cards show it. */}
            <AkTooltip
              arrow
              side="bottom"
              title={
                <AkTypography
                  variant="body2"
                  color="inherit"
                  className="p-1"
                  data-test-store-release-readiness-release-date-tooltipContent
                >
                  {releaseDate}
                </AkTypography>
              }
            >
              <span
                role="img"
                tabIndex={0}
                aria-label={releaseDate}
                className="
                  inline-flex size-8.5 items-center justify-center rounded-sm bg-neutral-100
                  outline-none
                  focus-visible:ring-3 focus-visible:ring-ring/50
                "
                data-test-store-release-readiness-release-date
              >
                <AkIcon name="material-symbols:event" className="size-4.5 text-foreground" />
              </span>
            </AkTooltip>
          </div>
        </div>

        <AkDivider color="light" className="my-4" />

        <ReleaseCardSummary
          failed={scan.failedCount}
          blocker={scan.blockerCount}
          warning={scan.warningCount}
          passed={scan.passedCount}
          untested={scan.untestedCount}
          overridden={scan.overriddenCount}
          total={scan.totalChecks}
          isLoading={summaryLoading(scan)}
          countsLoading={summaryRowLoading(scan)}
        />
      </div>
    </div>
  );
}
