import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { PrivacyAppDetailsScreen } from '@/features/dashboard/pages/privacy-module/app-details/route-screen';

/* What one app's privacy scans found, with the tab taken from the address. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/privacy-module_/$privacyProjectId/$tab'
)({
  staticData: { pageTitle: () => akMT('appDetails') },

  component: PrivacyAppDetailsScreen,
});
