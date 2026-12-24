import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';

import { FIRST_PAGE } from '@/features/reports/hooks/report-view/use-report-view';
import { ReportPreviewPage } from '@/features/reports/pages/report-preview';
import { reportPageSearchSchema } from '@/features/reports/schemas/report-page';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/preview/$reportId')({
  staticData: { pageTitle: () => akMT('reportModule.preview') },
  /* A non-numeric id parses to 0, which no report has, so the page says it is not available. */
  params: {
    parse: ({ reportId }) => ({
      reportId: z.coerce.number().int().catch(0).parse(reportId),
    }),
    stringify: ({ reportId }) => ({ reportId: String(reportId) }),
  },
  /* The table's page lives in the address, so a reload or a link keeps it; the first page is left out. */
  validateSearch: reportPageSearchSchema,
  search: { middlewares: [stripSearchParams(FIRST_PAGE)] },
  component: ReportPreviewPage,
});
