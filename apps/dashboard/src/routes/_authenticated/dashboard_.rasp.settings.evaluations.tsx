import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspEvaluationsPage } from '@/features/rasp';

/* The organization's imported eval runs. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/settings/evaluations')({
  staticData: { pageTitle: () => akMT('rasp.settings.tabs.evaluations') },
  component: RaspEvaluationsPage,
});
