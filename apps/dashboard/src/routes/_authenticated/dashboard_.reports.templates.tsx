import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { TemplatesPage } from '@/features/reports/pages/templates';
import { TEMPLATE_SEARCH_MAX_LENGTH } from '@/features/reports/pages/templates/templates';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/templates')({
  staticData: { pageTitle: () => akMT('reportModule.templates.title') },
  /* The words searched, so a narrowed list survives a reload and the back button. */
  validateSearch: z.object({
    search: z.string().max(TEMPLATE_SEARCH_MAX_LENGTH).optional().catch(undefined),
  }),
  component: TemplatesPage,
});
