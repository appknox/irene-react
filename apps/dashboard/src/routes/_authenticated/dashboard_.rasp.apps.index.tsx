import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspAppsPage } from '@/features/rasp';

/* The apps the organization protects; RASP opens here. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/')({
  staticData: { pageTitle: () => akMT('rasp.apps.title') },
  component: RaspAppsPage,
});
