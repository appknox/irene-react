import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspIntegrationsPage } from '@/features/rasp';

/* Splunk and the webhooks, a card each. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations/')({
  staticData: { pageTitle: () => akMT('rasp.integrations.title') },
  component: RaspIntegrationsPage,
});
