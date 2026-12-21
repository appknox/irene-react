import { memo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { ApiProject } from '@irene/api/services/project';

import { severityCounts } from '@/features/projects/pages/project-list/components/severity';
import { useProject } from '@/relations/project';

/**
 * The findings of the project's most recent upload, one capsule per severity.
 *
 * The counts are its own query, so a row that is scrolled past costs one small
 * request rather than widening the listing's own.
 */
const SeverityCellContent = function SeverityCell({ project }: Readonly<{ project: ApiProject }>) {
  const { risk, isPending, showsUnknownAnalysis } = useProject(project, { risk: true });
  const counts = severityCounts(risk, showsUnknownAnalysis);
  const overriddenPassedCount = risk?.overridden_passed_risk_count ?? 0;

  return (
    <span className="flex items-center gap-1.75" data-test-project-severity-cell>
      {counts.map((count) => (
        <AkTooltip key={count.key} title={count.label} side="bottom" arrow>
          <span
            className="
              flex min-w-12.25 items-center justify-center rounded-full border border-border px-1.75
              py-0.75
            "
            data-test-project-severity-count={count.key}
          >
            <span className={cn('size-2.5 shrink-0 rounded-full', count.dotClass)} />

            {isPending ? (
              <AkSkeleton variant="rounded" width="16px" height="18px" className="ml-1.75" />
            ) : (
              <AkTypography tag="span" variant="subtitle1" align="right" className="pl-1.75">
                {count.value}
              </AkTypography>
            )}

            {count.hasOverriddenPassedRisks && (
              <AkTooltip
                arrow
                side="bottom"
                className="w-70 whitespace-normal"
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
          </span>
        </AkTooltip>
      ))}
    </span>
  );
};

export const SeverityCell = memo(SeverityCellContent);
