import type { ApiRaspQuarantineSummary } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';

/** The refusal reasons rasp-api names, each described in the account's language. */
const KNOWN_REASONS = [
  'cert_mismatch',
  'install_unknown',
  'install_revoked',
  'tenant_suspended',
] as const;

/**
 * Whether a reason is one rasp-api names and the page describes.
 *
 * @param reason - The refusal's reason code.
 * @returns True for the reasons in `KNOWN_REASONS`.
 */
const isKnownReason = (reason: string): reason is (typeof KNOWN_REASONS)[number] =>
  (KNOWN_REASONS as readonly string[]).includes(reason);

/**
 * Whether a value is a map of counts, as the summary's reasons are.
 *
 * @param value - Any member of the summary.
 * @returns True for an object whose every value is a number.
 */
const isCountMap = (value: unknown): value is Record<string, number> =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every((count) => typeof count === 'number');

/**
 * Reads the summary's counts by reason, whichever name rasp-api gave them:
 * `byReason`, `reasons` (as the console it replaces read them) or `counts`
 * (as rasp-api's quarantine service answers today).
 *
 * @param summary - The quarantine summary, undefined until it answers.
 * @returns Each reason and its count, largest first.
 */
export function raspQuarantineReasons(summary?: ApiRaspQuarantineSummary): [string, number][] {
  const counts = [summary?.byReason, summary?.reasons, summary?.counts].find(isCountMap) ?? {};

  return Object.entries(counts).sort(([, left], [, right]) => right - left);
}

/**
 * The number of refusals: the summary's total when it states one, the sum of
 * its reasons when it does not.
 *
 * @param summary - The quarantine summary.
 * @returns The total.
 */
export function raspQuarantineTotal(summary?: ApiRaspQuarantineSummary) {
  return typeof summary?.total === 'number'
    ? summary.total
    : raspQuarantineReasons(summary).reduce((sum, [, count]) => sum + count, 0);
}

/**
 * What a refused install tried, for the reasons rasp-api names; any other
 * reason reads as its code.
 *
 * @param reason - The refusal's reason code.
 * @returns The description.
 */
export const describeRaspRefusal = (reason: string) =>
  isKnownReason(reason) ? akMT(`rasp.installs.quarantine.reasons.${reason}`) : reason;

/**
 * How many reports a refusal holds: the length of the batch its body carried
 * when that body is a JSON array, and one report otherwise.
 *
 * @param payload - The refused request, as rasp-api stored it.
 * @returns The number of reports held.
 */
export function countRaspHeldReports(payload: unknown) {
  const body =
    typeof payload === 'object' && payload !== null && 'body' in payload ? payload.body : null;

  if (typeof body !== 'string') {
    return 1;
  }

  try {
    const parsed: unknown = JSON.parse(body);

    return Array.isArray(parsed) ? parsed.length : 1;
  } catch {
    /* A body that is not JSON is one report, as the console it replaces counted it. */
    return 1;
  }
}
