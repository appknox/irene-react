import type { ComponentProps, ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkProgressBar } from '@irene/ui/ak-progress-bar';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

import { PassedOverrideMark } from '@/features/store-release-readiness/components/passed-override-mark';
import { ASSESSMENT_STATUS_DISPLAY } from '@/features/store-release-readiness/utils/assessment';
import { summaryProgressSegments } from '@/features/store-release-readiness/utils/scan';

type ReleaseCardSummaryProps = {
  failed: number;
  blocker: number;
  warning: number;
  passed: number;
  untested: number;
  overridden: number;
  total: number;
  isLoading: boolean;
  countsLoading: boolean;
};

type OutcomeRowProps = ComponentProps<'div'> & {
  label: string;
  dot: string;
  value: ReactNode;
};

type BreakdownRowProps = ComponentProps<'div'> & {
  label: string;
  icon: IconName;
  iconClassName: string;
  value: number;
};

/**
 * One outcome's count, keyed by the dot its segment of the bar takes.
 *
 * @param props.label - What is counted.
 * @param props.dot - The dot's colour class.
 * @param props.value - The count, or what stands in for it.
 */
function OutcomeRow({ label, dot, value, ...props }: Readonly<OutcomeRowProps>) {
  return (
    <div className="flex w-full items-center justify-between" {...props}>
      <div className="flex items-center gap-2">
        <span className={cn('inline-block size-2 shrink-0 rounded-full', dot)} aria-hidden />

        <AkTypography variant="body2" fontWeight="medium">
          {label}
        </AkTypography>
      </div>

      {value}
    </div>
  );
}

/**
 * Part of the failed count, indented under it.
 *
 * @param props.label - What is counted.
 * @param props.icon - Its mark.
 * @param props.iconClassName - The mark's colour.
 * @param props.value - How many.
 */
function BreakdownRow({
  label,
  icon,
  iconClassName,
  value,
  ...props
}: Readonly<BreakdownRowProps>) {
  return (
    <div className="flex w-full items-center justify-between pl-4" {...props}>
      <div className="flex items-center gap-1.5">
        <AkIcon name={icon} className={cn('size-3.5', iconClassName)} />

        <AkTypography variant="body2" color="textSecondary">
          {label}
        </AkTypography>
      </div>

      <AkTypography variant="body2" color="textSecondary">
        {value}
      </AkTypography>
    </div>
  );
}

/** A headline count. */
const outcomeValue = (value: number) => (
  <AkTypography variant="body2" fontWeight="bold">
    {value}
  </AkTypography>
);

/**
 * A scan's checks on its card: how many there are, one bar split into failed,
 * passed and untested, then the failed count with its blockers and warnings
 * under it, and the passed and untested counts.
 *
 * @param props.total - How many checks the scan runs, as the server counts them.
 * @param props.isLoading - Whether the scan is still running, which stripes the bar and leaves the total out.
 * @param props.countsLoading - Whether the passed and untested counts are still to come.
 */
export function ReleaseCardSummary({
  failed,
  blocker,
  warning,
  passed,
  untested,
  overridden,
  total,
  isLoading,
  countsLoading,
}: Readonly<ReleaseCardSummaryProps>) {
  const segments = summaryProgressSegments({ failed, passed, untested, isLoading });

  return (
    <div className="flex w-full flex-col" data-test-store-release-readiness-summary>
      <div className="flex w-full items-baseline justify-between gap-2">
        <AkTypography
          variant="subtitle1"
          tag="h3"
          fontWeight="medium"
          data-test-store-release-readiness-summary-heading
        >
          {akMT('storeReleaseReadiness.summaryScanHeading')}
        </AkTypography>

        {!isLoading && (
          <AkTypography
            variant="body2"
            color="textSecondary"
            data-test-store-release-readiness-summary-checks-count
          >
            {akMT('storeReleaseReadiness.summaryChecksCount', { count: total })}
          </AkTypography>
        )}
      </div>

      <div className="mt-3 w-full" data-test-store-release-readiness-summary-progress-bar>
        <AkProgressBar
          segments={segments}
          label={akMT('storeReleaseReadiness.summaryScanHeading')}
          className="h-2.5"
        />
      </div>

      <div className="mt-4 flex w-full flex-col gap-2.5">
        <OutcomeRow
          label={akMT('failed')}
          dot={ASSESSMENT_STATUS_DISPLAY.failed.dot}
          value={outcomeValue(failed)}
          data-test-store-release-readiness-summary-failed-row
        />

        <BreakdownRow
          label={akMT('storeReleaseReadiness.summaryBlockers')}
          icon={ASSESSMENT_STATUS_DISPLAY.blocker.icon}
          iconClassName={ASSESSMENT_STATUS_DISPLAY.blocker.colour}
          value={blocker}
          data-test-store-release-readiness-summary-blocker-row
        />

        <BreakdownRow
          label={akMT('storeReleaseReadiness.summaryWarnings')}
          icon="material-symbols:warning-outline"
          iconClassName={cn('text-warning-strong')}
          value={warning}
          data-test-store-release-readiness-summary-warning-row
        />
      </div>

      <AkDivider color="light" className="my-3.5" />

      <div className="flex w-full flex-col gap-2.5">
        <OutcomeRow
          label={akMT('passed')}
          dot={ASSESSMENT_STATUS_DISPLAY.passed.dot}
          data-test-store-release-readiness-summary-passed-row
          value={
            countsLoading ? (
              <AkSpinner
                className="size-4 text-primary"
                data-test-store-release-readiness-summary-passed-loader
              />
            ) : (
              <span className="flex items-center gap-1">
                <PassedOverrideMark overridden={overridden} />

                {outcomeValue(passed)}
              </span>
            )
          }
        />

        <OutcomeRow
          label={akMT('untested')}
          dot={ASSESSMENT_STATUS_DISPLAY.untested.dot}
          data-test-store-release-readiness-summary-untested-row
          value={
            countsLoading ? (
              <AkSpinner
                className="size-4 text-primary"
                data-test-store-release-readiness-summary-untested-loader
              />
            ) : (
              outcomeValue(untested)
            )
          }
        />
      </div>
    </div>
  );
}
