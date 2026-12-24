import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent, SbomFile } from '@irene/api/services/sbom';

import {
  isReachabilityNotApplicable,
  isReachabilityNotRun,
  isReachabilityRunning,
} from '@/relations/sbom';

import { SbomReachabilityPill } from '@/features/sbom/components/reachability-pill';
import { SbomReachabilityStatus } from '@/features/sbom/components/reachability-status';

/** How many counts a cell shows before the rest are folded into "+N". */
const MAX_VISIBLE_COUNTS = 1;

type CellProps = Readonly<{ component: SbomComponent; file: SbomFile }>;

/** The chip of an analysis still queued or running. */
const Analyzing = () => (
  <AkChip
    variant="semi-filled"
    size="small"
    color="default"
    label={akMT('analyzing')}
    data-test-sbom-component-reachability="analyzing"
  />
);

/** A dash for an analysis that ended without a result, with its error on hover. */
function NotRun({ error }: Readonly<{ error: string | null }>) {
  return (
    <AkTooltip
      title={<div className="max-w-[360px] whitespace-pre-line">{error}</div>}
      disabled={!error}
      arrow
      side="top"
    >
      <button type="button" className="font-bold" data-test-sbom-component-reachability="not-run">
        -
      </button>
    </AkTooltip>
  );
}

/**
 * The reachability of a component in the complete list: not applicable,
 * analysing, not run, or its verdict.
 *
 * @param props.component - The row.
 * @param props.file - The scan, whose analysis status decides what can be said.
 */
export function ReachabilityCell({ component, file }: CellProps) {
  if (isReachabilityNotApplicable(component, file)) {
    return (
      <AkTypography color="textSecondary" data-test-sbom-component-reachability="not-applicable">
        –
      </AkTypography>
    );
  }

  if (isReachabilityRunning(file)) {
    return <Analyzing />;
  }

  if (isReachabilityNotRun(file)) {
    return <NotRun error={file.reachabilityError} />;
  }

  return (
    <SbomReachabilityStatus
      verdict={component.reachability?.verdict}
      exposure={component.reachability?.exposure}
      compact
    />
  );
}

/** The counts of findings of each kind that there are, in order of weight. */
function reachabilityCounts({ reachability }: SbomComponent) {
  return [
    {
      tone: 'reachable',
      label: akMT('sbomModule.reachability.pathFound'),
      count: reachability?.path_found_count ?? 0,
    },
    {
      tone: 'potential',
      label: akMT('sbomModule.reachability.potential'),
      count: reachability?.potential_count ?? 0,
    },
    {
      tone: 'inconclusive',
      label: akMT('sbomModule.reachability.inconclusive'),
      count: reachability?.unknown_count ?? 0,
    },
  ] as const;
}

/**
 * The reachability findings of a component on insights: the weightiest kind,
 * with the others folded into "+N".
 *
 * @param props.component - The row.
 * @param props.file - The scan, whose analysis status decides what can be said.
 */
export function ReachabilityCountsCell({ component, file }: CellProps) {
  if (isReachabilityRunning(file)) {
    return <Analyzing />;
  }

  if (isReachabilityNotRun(file)) {
    return <NotRun error={file.reachabilityError} />;
  }

  const counts = reachabilityCounts(component).filter(({ count }) => count > 0);
  const hidden = counts.slice(MAX_VISIBLE_COUNTS);

  if (counts.length === 0) {
    return (
      <AkTypography
        fontWeight="bold"
        color="textSecondary"
        data-test-sbom-component-reachability="none"
      >
        -
      </AkTypography>
    );
  }

  return (
    <div className="flex flex-nowrap items-center gap-1">
      {counts.slice(0, MAX_VISIBLE_COUNTS).map(({ tone, label, count }) => (
        <SbomReachabilityPill key={tone} tone={tone} label={`${label} ${count}`} />
      ))}

      {hidden.length > 0 && (
        <AkTooltip
          title={
            <div className="whitespace-pre-line">
              {hidden.map(({ label, count }) => `${label} ${count}`).join('\n')}
            </div>
          }
          arrow
          side="top"
        >
          <button type="button" className="inline-flex" data-test-sbom-component-reachability-more>
            <AkChip variant="semi-filled" size="small" label={`+${hidden.length}`} />
          </button>
        </AkTooltip>
      )}
    </div>
  );
}
