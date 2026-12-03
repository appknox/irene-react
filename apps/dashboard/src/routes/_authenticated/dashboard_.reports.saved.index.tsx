import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { SavedReportsPage } from '@/features/reports/pages/saved-reports';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/saved/')({
  staticData: { pageTitle: () => akMT('reportModule.savedReports.title') },
  component: SavedReportsPage,
});
