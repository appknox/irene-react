import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';

import { FIRST_PAGE } from '@/features/reports/hooks/report-view/use-report-view';
import { SavedReportPage } from '@/features/reports/pages/saved-report';
import { reportPageSearchSchema } from '@/features/reports/schemas/report-page';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/saved/$savedReportId')({
  staticData: { pageTitle: () => akMT('reportModule.savedReports.title') },
  /* A non-numeric id parses to 0, which no report has, so the page shows "not available" rather than failing. */
  params: {
    parse: ({ savedReportId }) => ({
      savedReportId: z.coerce.number().int().catch(0).parse(savedReportId),
    }),
    stringify: ({ savedReportId }) => ({ savedReportId: String(savedReportId) }),
  },
  /* The table's page lives in the address, so a reload or a link keeps it; the first page is left out. */
  validateSearch: reportPageSearchSchema,
  search: { middlewares: [stripSearchParams(FIRST_PAGE)] },
  component: SavedReportPage,
});
