import type { ApiReportFilterChoice, ReportFilterChoice } from './types';

/**
 * Reads one filter value Luna sent into the { value, label } the filter UI uses.
 *
 * Luna sends [label, value] pairs because the Ember app reads them that way;
 * an older Luna sent objects, so both are accepted.
 *
 * @param choice - The value as Luna sent it.
 * @returns The value and its label.
 */
export const toReportFilterChoice = (choice: ApiReportFilterChoice): ReportFilterChoice =>
  'value' in choice ? choice : { label: choice[0], value: choice[1] };
