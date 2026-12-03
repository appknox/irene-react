import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { ReportPreviewPage } from '@/features/reports/pages/report-preview';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/preview/$reportId')({
  staticData: { pageTitle: () => akMT('reportModule.preview') },
  /* A non-numeric id parses to 0, which no report has, so the page says it is not available. */
  params: {
    parse: ({ reportId }) => ({
      reportId: z.coerce.number().int().catch(0).parse(reportId),
    }),
    stringify: ({ reportId }) => ({ reportId: String(reportId) }),
  },
  component: ReportPreviewPage,
});
