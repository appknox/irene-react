import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { StoreReleaseReadinessScan } from '@irene/api/services/store-release-readiness';
import type { IconName } from '@irene/ui/icons/sets';

import {
  summaryLoading,
  summaryRowLoading,
  verdictMeta,
} from '@/features/store-release-readiness/utils/scan';

import { PassedOverrideMark } from '@/features/store-release-readiness/components/passed-override-mark';
import { SummaryProgressBar } from '@/features/store-release-readiness/components/summary-progress-bar';
import { VerdictNote } from '@/features/store-release-readiness/components/verdict-note';
import { ASSESSMENT_STATUS_DISPLAY } from '@/features/store-release-readiness/utils/assessment';

type OutcomeTileProps = {
  kind: 'failed' | 'passed' | 'untested';
  label: string;
  value: number;
  loading?: boolean;
  mark?: ReactNode;
  children?: ReactNode;
};

type BreakdownProps = {
  kind: 'blocker' | 'warning';
  icon: IconName;
  iconClassName: string;
  label: string;
  value: number;
};

/**
 * One outcome's count: its dot and name, the count in bold under them, and
 * whatever breaks the count down on the count's row.
 *
 * @param props.kind - What is counted, for the test attribute.
 * @param props.label - What is counted.
 * @param props.value - The count.
 * @param props.loading - Shows a spinner while the count is still to come.
 * @param props.mark - Drawn beside the count, as the override mark is beside passed.
 * @param props.children - The breakdown, beside the count.
 */
function OutcomeTile({
  kind,
  label,
  value,
  loading = false,
  mark,
  children,
}: Readonly<OutcomeTileProps>) {
  return (
    <div className="flex min-w-0 flex-1 items-end gap-5 px-5 first:pl-0 last:pr-0">
      <div
        className="flex flex-col gap-1.5"
        data-test-store-release-readiness-scan-results-details-metric={kind}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-block size-2 shrink-0 rounded-full',
              ASSESSMENT_STATUS_DISPLAY[kind].dot
            )}
            aria-hidden
          />

          <AkTypography variant="body2" color="textSecondary">
            {label}
          </AkTypography>
        </div>

        {loading ? (
          <AkSpinner className="size-5 text-primary" />
        ) : (
          <div className="flex items-center gap-1.5">
            <AkTypography variant="h5" fontWeight="bold">
              {value}
            </AkTypography>

            {mark}
          </div>
        )}
      </div>

      {children && <div className="pb-0.75">{children}</div>}
    </div>
  );
}

/**
 * Part of the failed count, under it.
 *
 * @param props.kind - Blockers or warnings, for the test attribute.
 * @param props.icon - Its mark.
 * @param props.iconClassName - The mark's colour.
 * @param props.label - What is counted.
 * @param props.value - How many.
 */
function Breakdown({ kind, icon, iconClassName, label, value }: Readonly<BreakdownProps>) {
  return (
    <div
      className="flex items-center gap-1.5"
      data-test-store-release-readiness-scan-results-details-metric={kind}
    >
      <AkIcon name={icon} className={cn('size-3.5', iconClassName)} />

      <AkTypography variant="body2" color="textSecondary">
        {label}
      </AkTypography>

      <AkTypography variant="body2" fontWeight="medium">
        {value}
      </AkTypography>
    </div>
  );
}

/**
 * The rejection risk: its tower, and the label under it that explains the
 * verdict on hover or focus where it carries a note.
 *
 * @param props.verdict - The scan's verdict.
 */
function RiskBlock({ verdict }: Readonly<{ verdict: StoreReleaseReadinessScan['verdict'] }>) {
  const risk = verdictMeta(verdict);

  return (
    <div
      className="flex shrink-0 flex-col items-end gap-1"
      data-test-store-release-readiness-scan-results-details-risk
    >
      <risk.BigTower aria-hidden data-test-store-release-readiness-scan-results-details-risk-svg />

      <VerdictNote enabled={risk.hasVerdictNote}>
        <AkTypography
          fontWeight="medium"
          tabIndex={risk.hasVerdictNote ? 0 : undefined}
          className={cn(
            `
              flex items-center gap-1 rounded-xs text-sm outline-none
              focus-visible:ring-3 focus-visible:ring-ring/50
            `,
            risk.textColour
          )}
          data-test-store-release-readiness-scan-results-details-risk-label
          data-test-store-release-readiness-verdict-note={risk.hasVerdictNote || undefined}
        >
          {/* The info mark says the label explains itself on hover or focus; it takes the label's colour. */}
          {risk.hasVerdictNote && (
            <AkIcon
              name="material-symbols:info-outline"
              className="size-3.5"
              data-test-store-release-readiness-scan-results-details-risk-info-icon
            />
          )}

          {akMT(risk.labelKey)}
        </AkTypography>
      </VerdictNote>
    </div>
  );
}

/**
 * A scan's results at a glance: the heading with how many checks the scan
 * runs, the progress bar, the rejection risk with its tower, then the failed,
 * passed and untested counts side by side, with the blockers and warnings
 * on the failed count's row. The passed and untested counts give way to a
 * spinner while they are still to come.
 *
 * @param props.scan - The scan.
 */
export function ScanDetails({ scan }: Readonly<{ scan: StoreReleaseReadinessScan }>) {
  const isLoading = summaryLoading(scan);
  const rowsLoading = summaryRowLoading(scan);

  return (
    <div
      className="box-border flex w-full flex-col rounded-xs border border-border bg-background p-5"
      data-test-store-release-readiness-scan-results-details
    >
      <div className="flex w-full items-start justify-between gap-6">
        <div
          className="flex w-[70%] min-w-0 flex-col"
          data-test-store-release-readiness-scan-results-details-main
        >
          <div className="flex items-baseline gap-2.5">
            <AkTypography
              variant="h5"
              tag="h2"
              data-test-store-release-readiness-scan-results-details-heading
            >
              {akMT('scanResults')}
            </AkTypography>

            {!isLoading && (
              <AkTypography
                variant="body2"
                color="textSecondary"
                data-test-store-release-readiness-scan-results-details-checks-count
              >
                {akMT('storeReleaseReadiness.summaryChecksCount', { count: scan.totalChecks })}
              </AkTypography>
            )}
          </div>

          <div
            className="mt-3.5 w-full"
            data-test-store-release-readiness-scan-results-details-progress
          >
            <SummaryProgressBar
              failed={scan.failedCount}
              passed={scan.passedCount}
              untested={scan.untestedCount}
              isLoading={isLoading}
            />
          </div>
        </div>

        <RiskBlock verdict={scan.verdict} />
      </div>

      <AkDivider color="light" className="my-5 w-full" />

      <div
        className="flex w-full divide-x divide-border"
        data-test-store-release-readiness-scan-results-details-counts
      >
        <OutcomeTile kind="failed" label={akMT('failed')} value={scan.failedCount}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Breakdown
              kind="blocker"
              icon={ASSESSMENT_STATUS_DISPLAY.blocker.icon}
              iconClassName={ASSESSMENT_STATUS_DISPLAY.blocker.colour}
              label={akMT('storeReleaseReadiness.summaryBlockers')}
              value={scan.blockerCount}
            />

            <Breakdown
              kind="warning"
              icon="material-symbols:warning-outline"
              iconClassName={cn('text-warning-strong')}
              label={akMT('storeReleaseReadiness.summaryWarnings')}
              value={scan.warningCount}
            />
          </div>
        </OutcomeTile>

        <OutcomeTile
          kind="passed"
          label={akMT('passed')}
          value={scan.passedCount}
          loading={rowsLoading}
          mark={<PassedOverrideMark overridden={scan.overriddenCount} />}
        />

        <OutcomeTile
          kind="untested"
          label={akMT('untested')}
          value={scan.untestedCount}
          loading={rowsLoading}
        />
      </div>
    </div>
  );
}
