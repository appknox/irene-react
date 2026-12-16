import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { StoreReleaseReadinessScan } from '@irene/api/services/store-release-readiness';

import {
  summaryLoading,
  summaryRowLoading,
  verdictMeta,
} from '@/features/store-release-readiness/utils/scan';

import { SummaryProgressBar } from '@/features/store-release-readiness/components/summary-progress-bar';
import { VerdictNote } from '@/features/store-release-readiness/components/verdict-note';
import { ASSESSMENT_STATUS_DISPLAY } from '@/features/store-release-readiness/utils/assessment';

type MetricProps = {
  kind: 'failed' | 'blocker' | 'warning' | 'untested' | 'passed';
  mark: ReactNode;
  label: string;
  value: number;
  strong?: boolean;
  loading?: boolean;
};

/**
 * One count under the progress bar: its mark and name above, the count below.
 * A headline count is bold; a breakdown of the failed count is muted.
 *
 * @param props.kind - What is counted, for the test attribute.
 * @param props.mark - The dot or icon beside the name.
 * @param props.label - What is counted.
 * @param props.value - The count.
 * @param props.strong - Bold for a headline count, muted for a breakdown.
 * @param props.loading - Shows a spinner while the count is still to come.
 */
function Metric({
  kind,
  mark,
  label,
  value,
  strong = false,
  loading = false,
}: Readonly<MetricProps>) {
  const tone = strong ? 'bold' : undefined;
  const colour = strong ? undefined : 'textSecondary';

  return (
    <div
      className="flex shrink-0 flex-col gap-1"
      data-test-store-release-readiness-scan-results-details-metric={kind}
    >
      <div className="flex items-center gap-1">
        {mark}

        <AkTypography variant="body2" fontWeight={tone} color={colour} className="mr-3.5">
          {label}
        </AkTypography>
      </div>

      {loading ? (
        <AkSpinner className="size-4 text-primary" />
      ) : (
        <AkTypography variant="body2" fontWeight={tone} color={colour}>
          {value}
        </AkTypography>
      )}
    </div>
  );
}

/**
 * A coloured dot keying a headline count.
 *
 * @param props.colour - The dot's colour class.
 */
function Dot({ colour }: Readonly<{ colour: string }>) {
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', colour)} aria-hidden />;
}

/**
 * The icon keying a breakdown of the failed count.
 *
 * @param props.severity - Blockers or warnings.
 */
function SeverityMark({ severity }: Readonly<{ severity: 'blocker' | 'warning' }>) {
  const display = ASSESSMENT_STATUS_DISPLAY[severity];

  return <AkIcon name={display.icon} className={cn('size-4', display.colour)} />;
}

/**
 * A scan's results at a glance: the progress bar, the rejection risk with its
 * tower, and the counts in three groups — failed with its blockers and
 * warnings, untested, and passed. The untested and passed counts give way to a
 * spinner while they are still to come.
 *
 * @param props.scan - The scan.
 */
export function ScanDetails({ scan }: Readonly<{ scan: StoreReleaseReadinessScan }>) {
  const risk = verdictMeta(scan.verdict);
  const rowsLoading = summaryRowLoading(scan);

  return (
    <div
      className="box-border flex w-full flex-col rounded-xs border border-border bg-background p-4"
      data-test-store-release-readiness-scan-results-details
    >
      <div className="flex w-full items-start justify-between gap-3.5">
        <div
          className="flex w-[70%] min-w-0 flex-col items-start gap-1.75"
          data-test-store-release-readiness-scan-results-details-main
        >
          <AkTypography
            variant="h5"
            tag="h2"
            data-test-store-release-readiness-scan-results-details-heading
          >
            {akMT('scanResults')}
          </AkTypography>

          <div
            className="mt-1 w-full"
            data-test-store-release-readiness-scan-results-details-progress
          >
            <SummaryProgressBar
              failed={scan.failedCount}
              passed={scan.passedCount}
              untested={scan.untestedCount}
              isLoading={summaryLoading(scan)}
            />
          </div>
        </div>

        <div
          className="flex flex-col items-end gap-1"
          data-test-store-release-readiness-scan-results-details-risk
        >
          <risk.BigTower
            aria-hidden
            data-test-store-release-readiness-scan-results-details-risk-svg
          />

          <VerdictNote enabled={risk.hasVerdictNote}>
            <AkTypography
              fontWeight="medium"
              tabIndex={risk.hasVerdictNote ? 0 : undefined}
              className={cn(
                'rounded-xs text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                risk.textColour
              )}
              data-test-store-release-readiness-scan-results-details-risk-label
              data-test-store-release-readiness-verdict-note={risk.hasVerdictNote || undefined}
            >
              {akMT(risk.labelKey)}
            </AkTypography>
          </VerdictNote>
        </div>
      </div>

      <AkDivider color="dark" className="my-4 w-full" />

      <div
        className="flex w-full flex-wrap items-center gap-x-4.5 gap-y-1.75"
        data-test-store-release-readiness-scan-results-details-counts
      >
        <Metric
          kind="failed"
          mark={<Dot colour={ASSESSMENT_STATUS_DISPLAY.failed.dot} />}
          label={akMT('failed')}
          value={scan.failedCount}
          strong
        />

        <Metric
          kind="blocker"
          mark={<SeverityMark severity="blocker" />}
          label={akMT(ASSESSMENT_STATUS_DISPLAY.blocker.labelKey)}
          value={scan.blockerCount}
        />

        <Metric
          kind="warning"
          mark={<SeverityMark severity="warning" />}
          label={akMT(ASSESSMENT_STATUS_DISPLAY.warning.labelKey)}
          value={scan.warningCount}
        />

        <AkDivider color="dark" direction="vertical" className="h-8.5" />

        <Metric
          kind="untested"
          mark={<Dot colour={ASSESSMENT_STATUS_DISPLAY.untested.dot} />}
          label={akMT('untested')}
          value={scan.untestedCount}
          strong
          loading={rowsLoading}
        />

        <AkDivider color="dark" direction="vertical" className="h-8.5" />

        <Metric
          kind="passed"
          mark={<Dot colour={ASSESSMENT_STATUS_DISPLAY.passed.dot} />}
          label={akMT('passed')}
          value={scan.passedCount}
          strong
          loading={rowsLoading}
        />
      </div>
    </div>
  );
}
