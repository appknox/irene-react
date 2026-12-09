import { getCSSVariableValue } from '@irene/ui/css-variable';

/**
 * The ramp a day is shaded along, lightest for one scan.
 *
 * The chart base tinted towards white, so a day is read against the days
 * around it rather than against the brand. Red carries severity everywhere
 * else on this page, and a busy day is a volume, not a risk.
 *
 * A chart is drawn into its own tree rather than the page's, so each token is
 * resolved to a colour before it is handed over.
 *
 * @returns The ramp, lightest first.
 */
export const dayColours = () => [
  getCSSVariableValue('--color-scan-day-1', '#badbf5'),
  getCSSVariableValue('--color-scan-day-2', '#84beed'),
  getCSSVariableValue('--color-scan-day-3', '#469ee4'),
  getCSSVariableValue('--color-scan-day-4', '#087edb'),
];

/** What a day with nothing scanned on it is shaded. */
export const emptyDayColour = () => getCSSVariableValue('--color-neutral-100', '#f5f5f5');
