import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSdkEnrollmentPage } from '@/features/rasp';

/* Settings opens on SDK enrollment. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/settings/')({
  staticData: { pageTitle: () => akMT('rasp.settings.tabs.sdkEnrollment') },
  component: RaspSdkEnrollmentPage,
});
