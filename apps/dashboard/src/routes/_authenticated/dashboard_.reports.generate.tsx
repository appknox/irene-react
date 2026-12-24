import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { GeneratePage } from '@/features/reports/pages/generate';

/* The chat lives here, so the first message can move the address to its conversation, a child route, without remounting it. */
export const Route = createFileRoute('/_authenticated/dashboard_/reports/generate')({
  staticData: { pageTitle: () => akMT('reportModule.generateReport') },
  /* A predefined template to ask as the first message, by its id; its question stays in the frontend. */
  validateSearch: z.object({ template: z.string().optional() }),
  component: GeneratePage,
});
