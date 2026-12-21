import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkProgressBar } from '@irene/ui/ak-progress-bar';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { formatKnoxIqCount } from '@/features/projects/utils/format-knoxiq-count';
import type { SeverityCount } from '@/features/projects/pages/project-list/components/severity';

interface SeveritySectionProps {
  counts: SeverityCount[];
  overriddenPassedCount: number;
  isPending: boolean;
}

/**
 * The file's findings by severity: one bar divided between them, and a count
 * per severity below it.
 *
 * The bar is the same reading as the findings ring on the card KnoxIQ replaces,
 * laid out flat because the KnoxIQ card spends its height on the exploitability
 * section above.
 *
 * @param props.counts - One entry per severity shown, in the order they are read.
 * @param props.overriddenPassedCount - How many findings were passed by hand, which annotates the passed count.
 * @param props.isPending - Whether the counts are still coming.
 */
export function SeveritySection({
  counts,
  overriddenPassedCount,
  isPending,
}: Readonly<SeveritySectionProps>) {
  return (
    <div className="flex w-full flex-col gap-3.5 px-3.5" data-test-knoxiq-severity-section>
      <AkTypography variant="subtitle1" fontWeight="bold">
        {akMT('severityLevel')}
      </AkTypography>

      {isPending ? (
        <AkSkeleton variant="rectangular" width="100%" height="12px" />
      ) : (
        <AkProgressBar
          className="h-3 bg-severity-empty"
          label={akMT('severityLevel')}
          segments={counts.map((count) => ({
            key: count.key,
            count: count.value,
            className: count.dotClass,
          }))}
        />
      )}

      <div className="flex flex-wrap gap-3.5" data-test-knoxiq-severity-counts>
        {counts.map((count) => (
          <AkChip
            key={count.key}
            variant="outlined"
            label={formatKnoxIqCount(count.value)}
            className="h-6.5 rounded-2xl border-border text-sm"
            icon={<span className={cn('size-2.5 shrink-0 rounded-full', count.dotClass)} />}
            aria-label={`${count.label} - ${count.value}`}
            data-test-knoxiq-severity-count={count.key}
            deleteIcon={
              count.hasOverriddenPassedRisks === true ? (
                <AkTooltip
                  arrow
                  side="bottom"
                  className="w-80 whitespace-normal p-1.75"
                  title={akMT('ignoreVulnerabilityFileChartMessage', {
                    overridenPassedRiskCount: overriddenPassedCount,
                  })}
                >
                  <AkIcon
                    name="ic:outline-drive-file-rename-outline"
                    className="size-4 text-secondary"
                    data-test-knoxiq-severity-overridden-icon
                  />
                </AkTooltip>
              ) : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
