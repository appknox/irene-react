/**
 * A count as the KnoxIQ card reads it, padded to two digits.
 *
 * A single digit is padded so a column of counts lines up, and zero is left
 * alone so nothing reads as `00`.
 *
 * @param value - The count.
 * @returns The count as text.
 */
export const formatKnoxIqCount = (value: number) =>
  value === 0 ? '0' : String(value).padStart(2, '0');
