import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspInstallsPage } from '@/features/rasp';

/* The install registry; the Installs section opens here. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/installs/')({
  staticData: { pageTitle: () => akMT('rasp.installs.title') },
  component: RaspInstallsPage,
});
