import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { requireSavedReports } from '@/features/reports/guards';
import { SavedReportsPage } from '@/features/reports/pages/saved-reports';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/saved/')({
  staticData: { pageTitle: () => akMT('reportModule.savedReports.title') },
  beforeLoad: ({ context }) => requireSavedReports(context.queryClient, context.session.userId),
  component: SavedReportsPage,
});
