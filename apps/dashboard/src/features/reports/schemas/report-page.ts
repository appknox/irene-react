import { z } from 'zod';
import { FIRST_PAGE } from '@/features/reports/hooks/report-view/use-report-view';

/** The page sizes a report's table offers: 10, 25 and 50 rows. */
export const REPORT_PAGE_SIZES = [10, 25, 50] as const;

/**
 * A report page's search params: the table's page size and first row. A
 * missing or hand-edited value falls back to the first page, so a bad address
 * opens the report rather than erroring it.
 */
export const reportPageSearchSchema = z.object({
  limit: z.literal(REPORT_PAGE_SIZES).default(FIRST_PAGE.limit).catch(FIRST_PAGE.limit),
  offset: z.number().int().min(0).default(FIRST_PAGE.offset).catch(FIRST_PAGE.offset),
});

/** The page a report's address holds, once parsed. */
export type ReportPageSearch = z.infer<typeof reportPageSearchSchema>;
