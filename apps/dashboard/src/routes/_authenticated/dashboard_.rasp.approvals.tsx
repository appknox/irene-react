import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspApprovalsPage } from '@/features/rasp';

/* Strong actions waiting for a second operator, and those already decided. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/approvals')({
  staticData: { pageTitle: () => akMT('rasp.approvals.title') },
  component: RaspApprovalsPage,
});
