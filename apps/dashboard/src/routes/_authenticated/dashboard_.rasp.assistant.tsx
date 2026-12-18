import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspAssistantPage } from '@/features/rasp';

/* The assistant: aggregate questions over the tenant's RASP data. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/assistant')({
  staticData: { pageTitle: () => akMT('rasp.assistant.title') },
  component: RaspAssistantPage,
});
