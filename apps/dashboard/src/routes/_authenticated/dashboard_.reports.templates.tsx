import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { TemplatesPage } from '@/features/reports/pages/templates';

export const Route = createFileRoute('/_authenticated/dashboard_/reports/templates')({
  staticData: { pageTitle: () => akMT('reportModule.templates.title') },
  component: TemplatesPage,
});
