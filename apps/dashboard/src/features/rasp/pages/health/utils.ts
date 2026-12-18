import { getIntl } from '@irene/translations/intl';

/**
 * States a part of a whole as a percentage in the account's language, e.g.
 * `97.5%`; a whole of none has no share, so it reads as `unknown`.
 *
 * @param part - The part.
 * @param whole - The whole it is a part of.
 * @param unknown - What to say when the whole is 0.
 * @returns The share, or `unknown`.
 */
export const formatRaspShare = (part: number, whole: number, unknown: string) =>
  whole > 0
    ? getIntl().formatNumber(part / whole, { style: 'percent', maximumFractionDigits: 1 })
    : unknown;
