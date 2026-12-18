import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspReportsPage } from '@/features/rasp';

/* The scheduled reports, the Integrations section's second tab. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations/reports')({
  staticData: { pageTitle: () => akMT('rasp.integrations.tabs.reports') },
  component: RaspReportsPage,
});
