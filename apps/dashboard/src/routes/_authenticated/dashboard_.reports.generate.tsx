import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { GeneratePage } from '@/features/reports/pages/generate';

/* The chat lives here, so the first message can move the address to its conversation, a child route, without remounting it. */
export const Route = createFileRoute('/_authenticated/dashboard_/reports/generate')({
  staticData: { pageTitle: () => akMT('reportModule.generateReport') },
  component: GeneratePage,
});
