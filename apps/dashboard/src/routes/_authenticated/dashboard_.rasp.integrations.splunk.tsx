import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { raspIntegrationSearch, RaspSplunkPage } from '@/features/rasp';

/* The organization's Splunk. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations/splunk')({
  staticData: { pageTitle: () => akMT('rasp.integrations.title') },
  validateSearch: raspIntegrationSearch,
  component: RaspSplunkPage,
});
