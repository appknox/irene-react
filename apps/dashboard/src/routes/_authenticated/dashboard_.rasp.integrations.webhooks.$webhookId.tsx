import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { raspIntegrationSearch, RaspWebhookPage } from '@/features/rasp';

/* One webhook. */
export const Route = createFileRoute(
  '/_authenticated/dashboard_/rasp/integrations/webhooks/$webhookId'
)({
  staticData: { pageTitle: () => akMT('rasp.integrations.title') },
  validateSearch: raspIntegrationSearch,
  component: function WebhookRoute() {
    const { webhookId } = Route.useParams();

    return <RaspWebhookPage key={webhookId} webhookId={webhookId} />;
  },
});
