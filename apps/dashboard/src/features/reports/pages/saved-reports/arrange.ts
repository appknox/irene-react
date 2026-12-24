import type { ApiSavedReportSummary } from '@irene/api/services/saved-report';

/** The orders the Saved reports list can be read in. */
export const SAVED_REPORT_SORTS = ['updated', 'created', 'name'] as const;

/** One order of the Saved reports list. */
export type SavedReportSort = (typeof SAVED_REPORT_SORTS)[number];

type Compare = (a: ApiSavedReportSummary, b: ApiSavedReportSummary) => number;

/* Newest first for dates; names as a person reads them, so "Report 2" comes before "Report 10". */
const COMPARE: Record<SavedReportSort, Compare> = {
  updated: (a, b) => Date.parse(b.updated_on) - Date.parse(a.updated_on),
  created: (a, b) => Date.parse(b.created_on) - Date.parse(a.created_on),
  name: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }),
};

/**
 * The reports to list: those whose name or question holds the search,
 * ignoring case, in the chosen order. Pinned reports stay on top in every
 * order, since pinning is how an account keeps a report in reach.
 *
 * @param reports - Every saved report.
 * @param search - What was typed in the search field.
 * @param sort - The chosen order.
 * @returns A new list; the one passed in is left as it was.
 */
export function arrangeSavedReports(
  reports: readonly ApiSavedReportSummary[],
  search: string,
  sort: SavedReportSort
): ApiSavedReportSummary[] {
  const needle = search.trim().toLowerCase();

  return reports
    .filter(
      (report) =>
        !needle ||
        report.name.toLowerCase().includes(needle) ||
        report.query.toLowerCase().includes(needle)
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || COMPARE[sort](a, b));
}
