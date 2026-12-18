import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspHealthPage } from '@/features/rasp';

/* The fleet's operational signals and the tenant's readiness. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/installs/health')({
  staticData: { pageTitle: () => akMT('rasp.installs.tabs.health') },
  component: RaspHealthPage,
});
