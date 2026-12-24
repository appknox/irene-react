import { SBOM_REACHABILITY_SCAN_STATUS } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTooltip } from '@irene/ui/ak-tooltip';

const { PENDING, IN_PROGRESS, COMPLETED, FAILED, SKIPPED, TIMED_OUT } =
  SBOM_REACHABILITY_SCAN_STATUS;

/* The reachability statuses extend the scan statuses, so one table reads every stage. */
const STAGE_STATUS = {
  [PENDING]: { labelKey: 'chipStatus.pending', color: 'warn' },
  [IN_PROGRESS]: { labelKey: 'chipStatus.inProgress', color: 'warn' },
  [COMPLETED]: { labelKey: 'chipStatus.completed', color: 'success' },
  [FAILED]: { labelKey: 'chipStatus.failed', color: 'error' },
  [SKIPPED]: { labelKey: 'chipStatus.skipped', color: 'default' },
  [TIMED_OUT]: { labelKey: 'chipStatus.timedOut', color: 'error' },
} as const;

/** The statuses that carry an error worth showing. */
const ERROR_STATUSES: ReadonlySet<number> = new Set([FAILED, SKIPPED, TIMED_OUT]);

/** Props for the `SbomScanStageChip` component. */
interface SbomScanStageChipProps {
  label: string;
  status: keyof typeof STAGE_STATUS | null;
  error?: string | null;
}

/**
 * How far one stage of a scan has got, with its error on hover once it has
 * failed, been skipped or timed out.
 *
 * @param props.label - The stage.
 * @param props.status - Its status; `null` reads as not started.
 * @param props.error - What went wrong.
 */
export function SbomScanStageChip({ label, status, error }: Readonly<SbomScanStageChipProps>) {
  const stage = status === null ? undefined : STAGE_STATUS[status];
  const text = akMT(stage?.labelKey ?? 'notStarted');
  const shownError = status !== null && ERROR_STATUSES.has(status) ? error : undefined;

  return (
    <AkTooltip
      title={<div className="max-w-[360px] whitespace-pre-line">{shownError}</div>}
      disabled={!shownError}
      arrow
      side="top"
    >
      <button type="button" className="inline-flex" data-test-sbom-scan-stage={label}>
        <AkChip
          variant="semi-filled"
          size="small"
          color={stage?.color ?? 'default'}
          label={`${label}: ${text}`}
        />
      </button>
    </AkTooltip>
  );
}
