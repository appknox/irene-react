import type { ApiRiskThreshold } from '@irene/api/services/integration';
import { ENUMS } from '@irene/enums';

/**
 * The severities an integration can be set to report at, lowest first.
 *
 * Untested is left out: an integration reports findings, and a finding that was
 * never tested has nothing to report.
 */
export const THRESHOLDS: ApiRiskThreshold[] = [
  ENUMS.THRESHOLD.LOW,
  ENUMS.THRESHOLD.MEDIUM,
  ENUMS.THRESHOLD.HIGH,
  ENUMS.THRESHOLD.CRITICAL,
];

/** Where a sink starts before anyone has chosen a severity for it. */
export const DEFAULT_THRESHOLD: ApiRiskThreshold = ENUMS.THRESHOLD.LOW;

/**
 * Reads a threshold off a value that came back from the server.
 *
 * @param value - Whatever the server held.
 * @returns The threshold, falling back to the lowest where the value names none.
 */
export const asThreshold = (value: number | null | undefined): ApiRiskThreshold =>
  THRESHOLDS.find((threshold) => threshold === value) ?? DEFAULT_THRESHOLD;
