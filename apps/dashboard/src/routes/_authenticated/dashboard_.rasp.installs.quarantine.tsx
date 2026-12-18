import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspQuarantinePage } from '@/features/rasp';

/* The installs refused at first contact, and the reports they hold. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/installs/quarantine')({
  staticData: { pageTitle: () => akMT('rasp.installs.tabs.quarantine') },
  component: RaspQuarantinePage,
});
