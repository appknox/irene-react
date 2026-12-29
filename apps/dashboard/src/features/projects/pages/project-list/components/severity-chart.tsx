import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChart, type AkChartOption } from '@irene/ui/ak-chart';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { getCSSVariableValue } from '@irene/ui/css-variable';

import {
  totalRiskCount,
  type SeverityCount,
} from '@/features/projects/pages/project-list/components/severity';

// The chart is a canvas, which inherits no stylesheet, so its colours are read from the theme.
const getSeverityColor = (name: string) => getCSSVariableValue(`--color-severity-${name}`);

const buildChartOption = (counts: SeverityCount[]): AkChartOption => {
  const isEmpty = totalRiskCount(counts) === 0;

  return {
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: ['65%', '100%'],
        label: { show: false },
        emphasis: { scale: false },
        color: counts.map((count) => getSeverityColor(isEmpty ? 'empty' : count.key)),
        data: counts.map((count) => ({ name: count.label, value: count.value })),
      },
    ],
  };
};

interface SeverityChartProps {
  counts: SeverityCount[];
  overriddenPassedCount: number;
  isPending: boolean;
}

/**
 * The ring of a file's findings and the counts beside it.
 *
 * A file with no findings at all still draws a ring, in the empty colour, so
 * the card keeps its shape rather than collapsing to a legend.
 *
 * @param props.counts - One entry per severity shown.
 * @param props.overriddenPassedCount - How many findings were passed by hand, which annotates the passed row.
 * @param props.isPending - Whether the counts are still being fetched.
 */
export function SeverityChart({
  counts,
  overriddenPassedCount,
  isPending,
}: Readonly<SeverityChartProps>) {
  return (
    <div
      className="flex w-full items-center justify-center gap-10.5 p-5.25"
      data-test-project-severity-chart
    >
      {isPending ? (
        <span
          className="size-36.25 shrink-0 rounded-full border-26 border-severity-empty"
          data-test-project-severity-chart-pending
        />
      ) : (
        <AkChart
          option={buildChartOption(counts)}
          className="size-36.25 shrink-0"
          ariaLabel={akMT('severityLevel')}
        />
      )}

      <div className="flex max-w-50 flex-1 flex-col gap-1.75">
        {counts.map((count, index) => (
          <Fragment key={count.key}>
            {index > 0 && <AkDivider />}

            <div className="flex w-full items-center justify-between gap-2.5 pr-3.5">
              <div
                className={cn(
                  'flex w-full items-center justify-between',
                  count.hasOverriddenPassedRisks && 'w-[calc(100%-32px)]'
                )}
              >
                <div className="flex items-center gap-4.5">
                  <span className={cn('size-2.5 shrink-0 rounded-full', count.dotClass)} />

                  <AkTypography tag="span">{count.label}</AkTypography>
                </div>

                {isPending ? (
                  <AkSkeleton variant="rectangular" width="22px" height="19px" />
                ) : (
                  <AkTypography tag="span" variant="subtitle1" align="right" className="pl-3.5">
                    {count.value}
                  </AkTypography>
                )}
              </div>

              {count.hasOverriddenPassedRisks && (
                <AkTooltip
                  arrow
                  side="right"
                  className="w-80 whitespace-normal p-1.75"
                  title={akMT('ignoreVulnerabilityFileChartMessage', {
                    overridenPassedRiskCount: overriddenPassedCount,
                  })}
                >
                  <AkIcon
                    name="ic:outline-drive-file-rename-outline"
                    className="size-4.5 text-foreground-muted"
                    data-test-project-severity-overridden-icon
                  />
                </AkTooltip>
              )}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
