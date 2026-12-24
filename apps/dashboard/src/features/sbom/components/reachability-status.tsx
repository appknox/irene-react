import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  REACHABILITY_EXPLANATION_KEYS,
  REACHABILITY_LABEL_KEYS,
  reachabilityTone,
  verdictForExposure,
} from '@/features/sbom/utils/reachability';

import { SbomReachabilityPill } from './reachability-pill';

/** Reachable is the only solid badge; every other verdict stays semi-filled. */
const CHIP_STYLE = {
  reachable: { variant: 'filled', color: 'error' },
  potential: { variant: 'semi-filled', color: 'warn' },
  'no-path': { variant: 'semi-filled', color: 'default' },
  unsupported: { variant: 'semi-filled', color: 'default' },
  inconclusive: { variant: 'semi-filled', color: 'default' },
} as const;

/** Props for the `SbomReachabilityStatus` component. */
interface SbomReachabilityStatusProps {
  verdict?: string | null;
  /** Wins over `verdict` when the server sends it. */
  exposure?: string | null;
  /** Draws a dash, not "Inconclusive", when there is no verdict at all. */
  compact?: boolean;
  /** Replaces the verdict's explanation in the tooltip. */
  tooltip?: string | null;
  /** Draws the capsule with a dot instead of the chip. */
  pill?: boolean;
}

/**
 * A reachability verdict, with what it means on hover.
 *
 * @param props.verdict - The verdict as the server names it.
 * @param props.exposure - The exposure, which wins over the verdict.
 * @param props.compact - Whether a missing verdict reads as a dash.
 * @param props.tooltip - Text in place of the explanation.
 * @param props.pill - Whether to draw the pill form.
 */
export function SbomReachabilityStatus({
  verdict,
  exposure,
  compact = false,
  tooltip,
  pill = false,
}: Readonly<SbomReachabilityStatusProps>) {
  const shown = verdictForExposure(exposure) ?? verdict ?? null;

  if (compact && !shown) {
    return (
      <AkTypography fontWeight="bold" data-test-sbom-reachability-empty>
        -
      </AkTypography>
    );
  }

  const tone = reachabilityTone(shown);
  const label = akMT(REACHABILITY_LABEL_KEYS[tone]);
  const explanation = tooltip || akMT(REACHABILITY_EXPLANATION_KEYS[tone]);

  return (
    <AkTooltip
      title={<div className="max-w-[360px] whitespace-pre-line">{explanation}</div>}
      arrow
      side="top"
    >
      <button type="button" className="inline-flex" data-test-sbom-reachability-status={label}>
        {pill ? (
          <SbomReachabilityPill label={label} tone={tone} />
        ) : (
          <AkChip
            variant={CHIP_STYLE[tone].variant}
            color={CHIP_STYLE[tone].color}
            size="small"
            label={label}
            className="uppercase"
          />
        )}
      </button>
    </AkTooltip>
  );
}
