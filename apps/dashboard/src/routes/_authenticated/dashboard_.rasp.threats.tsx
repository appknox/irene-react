import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspThreatCenterLayout, raspThreatsSearch } from '@/features/rasp';

/* Threat Center: its Overview, Events and Devices tabs, each a route of its own beneath it. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats')({
  staticData: { pageTitle: () => akMT('rasp.threats.title') },
  component: RaspThreatCenterLayout,
  validateSearch: raspThreatsSearch,
});
