import type { ComponentProps, ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import {
  ASSESSMENT_STATUS_DISPLAY,
  type AssessmentSeverity,
} from '@/features/store-release-readiness/utils/assessment';

type SummaryStatusListProps = {
  failed: number;
  blocker: number;
  warning: number;
  passed: number;
  untested: number;
  overridden?: number;
  passedValueLoading?: boolean;
  untestedValueLoading?: boolean;
};

type StatusRowProps = ComponentProps<'div'> & {
  label: ReactNode;
  value: ReactNode;
  dot: string;
};

type NestedRowProps = ComponentProps<'div'> & {
  value: number;
  severity: AssessmentSeverity;
};

/**
 * One headline count, with the coloured dot it is keyed by.
 *
 * @param props.label - What is counted.
 * @param props.value - The count, or what stands in for it.
 * @param props.dot - The dot's colour class.
 */
function StatusRow({ label, value, dot, ...props }: Readonly<StatusRowProps>) {
  return (
    <div className="flex w-full items-center justify-between" {...props}>
      <div className="flex items-center gap-1">
        <span className={cn('inline-block size-2 shrink-0 rounded-full', dot)} aria-hidden />

        <AkTypography variant="body2" fontWeight="bold">
          {label}
        </AkTypography>
      </div>

      {value}
    </div>
  );
}

/**
 * A failed count's breakdown into blockers or warnings.
 *
 * @param props.value - How many.
 * @param props.severity - Blockers or warnings, each with its own mark.
 */
function NestedRow({ value, severity, ...props }: Readonly<NestedRowProps>) {
  const display = ASSESSMENT_STATUS_DISPLAY[severity];

  return (
    <div className="mt-2.5 flex w-full items-center justify-between pl-4" {...props}>
      <div className="flex items-center gap-1">
        <AkIcon name={display.icon} className={cn('size-4', display.colour)} />

        <AkTypography variant="body2" color="textSecondary">
          {akMT(display.labelKey)}
        </AkTypography>
      </div>

      <AkTypography variant="body2" color="textSecondary">
        {value}
      </AkTypography>
    </div>
  );
}

/**
 * A scan's counts: failed with its blockers and warnings, then passed, then
 * untested. The passed and untested counts give way to a spinner while they
 * are still to come, and the passed count is marked when any check was
 * overridden to pass.
 *
 * @param props.overridden - Checks overridden to pass; the mark shows above zero.
 * @param props.passedValueLoading - Shows a spinner for the passed count.
 * @param props.untestedValueLoading - Shows a spinner for the untested count.
 */
export function SummaryStatusList({
  failed,
  blocker,
  warning,
  passed,
  untested,
  overridden = 0,
  passedValueLoading = false,
  untestedValueLoading = false,
}: Readonly<SummaryStatusListProps>) {
  const overrideMessage = akMT('storeReleaseReadiness.summaryOverrideMessage', {
    overriddenCount: overridden,
  });

  return (
    <div className="mt-3 w-full" data-test-store-release-readiness-summary-status-list>
      <div className="w-full" data-test-store-release-readiness-summary-failed-section>
        <StatusRow
          label={akMT('failed')}
          dot={ASSESSMENT_STATUS_DISPLAY.failed.dot}
          data-test-store-release-readiness-summary-failed-row
          value={
            <AkTypography variant="body2" fontWeight="bold">
              {failed}
            </AkTypography>
          }
        />

        <NestedRow
          value={blocker}
          severity="blocker"
          data-test-store-release-readiness-summary-blocker-row
        />

        <NestedRow
          value={warning}
          severity="warning"
          data-test-store-release-readiness-summary-warning-row
        />
      </div>

      <AkDivider
        color="dark"
        className="my-3"
        data-test-store-release-readiness-summary-divider-after-failed
      />

      <StatusRow
        label={akMT('passed')}
        dot={ASSESSMENT_STATUS_DISPLAY.passed.dot}
        data-test-store-release-readiness-summary-passed-row
        value={
          passedValueLoading ? (
            <AkSpinner
              className="size-4 text-primary"
              data-test-store-release-readiness-summary-passed-loader
            />
          ) : (
            <div className="flex items-center gap-1">
              {overridden > 0 && (
                <AkTooltip
                  arrow
                  side="bottom"
                  title={
                    <AkTypography
                      variant="body2"
                      className="w-60 p-1.75 whitespace-normal"
                      data-test-store-release-readiness-summary-passed-override-tooltipContent
                    >
                      {overrideMessage}
                    </AkTypography>
                  }
                >
                  <span
                    className="inline-flex"
                    data-test-store-release-readiness-summary-passed-override-tooltip
                  >
                    <AkIcon
                      name="material-symbols:border-color-outline"
                      role="img"
                      aria-hidden={false}
                      aria-label={overrideMessage}
                      className="size-4 text-secondary"
                      data-test-store-release-readiness-summary-passed-override-icon
                    />
                  </span>
                </AkTooltip>
              )}

              <AkTypography variant="body2" fontWeight="bold">
                {passed}
              </AkTypography>
            </div>
          )
        }
      />

      <AkDivider
        color="dark"
        className="my-3"
        data-test-store-release-readiness-summary-divider-after-passed
      />

      <StatusRow
        label={akMT('untested')}
        dot={ASSESSMENT_STATUS_DISPLAY.untested.dot}
        data-test-store-release-readiness-summary-untested-row
        value={
          untestedValueLoading ? (
            <AkSpinner
              className="size-4 text-primary"
              data-test-store-release-readiness-summary-untested-loader
            />
          ) : (
            <AkTypography variant="body2" fontWeight="bold">
              {untested}
            </AkTypography>
          )
        }
      />
    </div>
  );
}
