import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspWebhooksPage } from '@/features/rasp';

/* Every webhook. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations/webhooks/')({
  staticData: { pageTitle: () => akMT('rasp.integrations.title') },
  component: RaspWebhooksPage,
});
