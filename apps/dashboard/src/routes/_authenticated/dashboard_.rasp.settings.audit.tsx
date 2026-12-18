import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspAuditPage } from '@/features/rasp';

/* The append-only audit log, and the four-eyes record above it. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/settings/audit')({
  staticData: { pageTitle: () => akMT('rasp.settings.tabs.audit') },
  component: RaspAuditPage,
});
