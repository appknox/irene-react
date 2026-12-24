import type { MessageId } from '@irene/translations/messages';

/** How one vulnerability, or a component's roll-up of them, is exposed; the values `reachability` filters on. */
export const SBOM_FINDING_EXPOSURE = {
  CONFIRMED: 'CONFIRMED_EXPOSURE',
  POTENTIAL: 'POTENTIAL_EXPOSURE',
  NONE_OBSERVED: 'NO_EXPOSURE_OBSERVED',
  UNKNOWN: 'UNKNOWN',
  UNSUPPORTED: 'UNSUPPORTED',
} as const;

/** The verdict families the screens tell apart, each with its own colour, label and explanation. */
export type ReachabilityTone =
  'reachable' | 'potential' | 'inconclusive' | 'no-path' | 'unsupported';

const PATH_FOUND_VERDICTS = new Set(['REACHABLE', 'CONFIRMED_REACHABLE', 'CONDITION_MET']);
const POTENTIAL_VERDICTS = new Set(['POTENTIALLY_REACHABLE', 'CONDITION_POSSIBLY_MET']);
const NO_PATH_VERDICTS = new Set(['NO_PATH_FOUND', 'CONDITION_NOT_MET']);

/** The verdicts that decide nothing. A verdict the client does not know is not one of them. */
const QUIET_VERDICTS = new Set(['UNKNOWN', 'UNSUPPORTED']);

/** The verdict that stands for each exposure, so labels and colours have one source. */
const EXPOSURE_TO_VERDICT: Record<string, string | undefined> = {
  [SBOM_FINDING_EXPOSURE.CONFIRMED]: 'CONFIRMED_REACHABLE',
  [SBOM_FINDING_EXPOSURE.POTENTIAL]: 'POTENTIALLY_REACHABLE',
  [SBOM_FINDING_EXPOSURE.NONE_OBSERVED]: 'NO_PATH_FOUND',
  [SBOM_FINDING_EXPOSURE.UNSUPPORTED]: 'UNSUPPORTED',
  [SBOM_FINDING_EXPOSURE.UNKNOWN]: 'UNKNOWN',
};

/** The family a verdict belongs to; a verdict the client does not know reads as inconclusive. */
export function reachabilityTone(verdict?: string | null): ReachabilityTone {
  if (PATH_FOUND_VERDICTS.has(verdict ?? '')) {
    return 'reachable';
  }

  if (POTENTIAL_VERDICTS.has(verdict ?? '')) {
    return 'potential';
  }

  if (NO_PATH_VERDICTS.has(verdict ?? '')) {
    return 'no-path';
  }

  return verdict === 'UNSUPPORTED' ? 'unsupported' : 'inconclusive';
}

/** The verdict for an exposure, `null` without one, and unknown for an exposure the client does not know. */
export const verdictForExposure = (exposure?: string | null) =>
  exposure ? (EXPOSURE_TO_VERDICT[exposure] ?? 'UNKNOWN') : null;

/** The verdict a finding is shown by: its exposure's, else its own, else none. */
export const findingDisplayVerdict = (finding?: { verdict?: string; exposure?: string } | null) =>
  verdictForExposure(finding?.exposure) ?? finding?.verdict ?? null;

/** Whether a verdict says nothing about the vulnerability, which a missing one does not either. */
export const isQuietReachabilityVerdict = (verdict?: string | null) =>
  !verdict || QUIET_VERDICTS.has(verdict);

/** Whether a path to the vulnerable code was proven. */
export const isConfirmedFinding = (finding?: { verdict?: string; exposure?: string } | null) =>
  reachabilityTone(findingDisplayVerdict(finding)) === 'reachable';

/** Whether a path to the vulnerable code was proven or may exist. */
export const isReachableOrPotentialFinding = (
  finding?: { verdict?: string; exposure?: string } | null
) => ['reachable', 'potential'].includes(reachabilityTone(findingDisplayVerdict(finding)));

export const REACHABILITY_LABEL_KEYS = {
  reachable: 'sbomModule.reachability.pathFound',
  potential: 'sbomModule.reachability.potential',
  'no-path': 'sbomModule.reachability.noPathFound',
  unsupported: 'sbomModule.reachability.unsupported',
  inconclusive: 'sbomModule.reachability.inconclusive',
} as const satisfies Record<ReachabilityTone, MessageId>;

export const REACHABILITY_EXPLANATION_KEYS = {
  reachable: 'sbomModule.reachability.explanation.reachable',
  potential: 'sbomModule.reachability.explanation.potential',
  'no-path': 'sbomModule.reachability.explanation.noPathFound',
  unsupported: 'sbomModule.reachability.explanation.unsupported',
  inconclusive: 'sbomModule.reachability.explanation.inconclusive',
} as const satisfies Record<ReachabilityTone, MessageId>;
