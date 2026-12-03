import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { ConversationPage } from '@/features/reports/pages/generate';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/chat/$conversationId')({
  staticData: { pageTitle: () => akMT('reportModule.generateReport') },
  component: ConversationPage,
});
