import { getIntl } from '@irene/translations/intl';

/**
 * Formats a count in the account's language, e.g. `1,284`.
 *
 * @param value - The count.
 * @returns The count, grouped.
 */
export const formatRaspCount = (value: number) => getIntl().formatNumber(value);

/**
 * Formats a count for a narrow cell: grouped up to a million, and shortened
 * from there, e.g. `1,284` and `14M`. The full count goes in the element's title.
 *
 * @param value - The count.
 * @returns The count, no longer than seven characters below a billion.
 */
export const formatRaspCompactCount = (value: number) =>
  value < 1_000_000
    ? formatRaspCount(value)
    : getIntl().formatNumber(value, { notation: 'compact', maximumFractionDigits: 1 });

/**
 * States a metric the server may not measure: null is unknown, never zero, so
 * a denominator nobody can compute is said to be unknown rather than shown as 0.
 *
 * @param value - The metric, null when no contract measures it.
 * @param unknown - What to say when it is null.
 * @returns The count, or `unknown`.
 */
export const formatRaspMetric = (value: number | null | undefined, unknown: string) =>
  value === null || value === undefined ? unknown : formatRaspCount(value);

/**
 * Shortens a digest for a narrow cell, keeping its head so it can still be
 * searched for; the full value goes in the element's title.
 *
 * @param digest - The hex digest.
 * @param length - How many characters to keep.
 * @returns The head of the digest and an ellipsis, or the digest when it is short.
 */
export const shortenRaspDigest = (digest: string, length = 16) =>
  digest.length > length ? `${digest.slice(0, length)}…` : digest;
