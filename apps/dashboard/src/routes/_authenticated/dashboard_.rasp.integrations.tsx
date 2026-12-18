import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspIntegrationsLayout } from '@/features/rasp';

/* The Integrations section: its header and tabs around whichever tab is open. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations')({
  staticData: { pageTitle: () => akMT('rasp.integrations.title') },
  component: RaspIntegrationsLayout,
});
