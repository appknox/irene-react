import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';

import { PrivacyAppDetailsScreen } from '@/features/dashboard/pages/privacy-module/app-details/route-screen';
import { privacyTabTitle } from '@/features/dashboard/pages/privacy-module/app-details/utils/findings-tabs';
import { joinDocumentTitle } from '@/utils/document-title';
import type { RouterPageTitleContext } from '@/router';

/* What one app's privacy scans found, with the tab taken from the address. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/privacy-module_/$privacyProjectId/$tab'
)({
  staticData: {
    pageTitle: ({ params }: RouterPageTitleContext<'/$privacyProjectId/$tab'>) =>
      joinDocumentTitle(privacyTabTitle(params.tab), akMT('appDetails')),
  },

  component: PrivacyAppDetailsScreen,
});
