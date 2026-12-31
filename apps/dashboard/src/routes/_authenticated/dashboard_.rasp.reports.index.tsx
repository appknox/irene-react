import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspReportsPage } from '@/features/rasp';

/* Every report. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/reports/')({
  staticData: { pageTitle: () => akMT('rasp.reports.title') },
  component: RaspReportsPage,
});
