import { z } from 'zod';

/** The outcomes the assessment table can be narrowed to, `all` first. */
export const ASSESSMENT_FILTERS = ['all', 'failed', 'passed', 'untested'] as const;

/** The scan's search with nothing chosen, which is also what is left out of the URL. */
export const SCAN_RESULTS_SEARCH_DEFAULTS: { status: 'all'; categories: string[] } = {
  status: 'all',
  categories: [],
};

/*
  The outcome and categories the assessment table is narrowed to, kept in the
  URL so a narrowed table can be shared and survives going back. A value that
  cannot be read falls back to showing everything.
*/
export const scanResultsSearchSchema = z.object({
  status: z.enum(ASSESSMENT_FILTERS).default('all').catch('all'),
  categories: z.array(z.string()).default([]).catch([]),
});

/** The scan's search once read. */
export type ScanResultsSearch = z.infer<typeof scanResultsSearchSchema>;
