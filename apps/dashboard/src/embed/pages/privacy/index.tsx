import { akMT } from '@irene/translations/intl';
import { PRIVACY_MODULE_PATH } from '@/features/dashboard/pages/privacy-module/utils/navigation';

import { createEmbeddedScreen } from '../create-screen';
import { PrivacyAppDetails, PrivacyAppList } from './pages';

/**
 * The privacy module, as a screen drawn inside the host's own routes.
 *
 * The host serves the list and each set of findings from a route of its own, so
 * `hostRouteOf` is the address itself: moving between them pushes, and narrowing
 * the list, which keeps the address, replaces.
 */
export const PrivacyModule = createEmbeddedScreen({
  basePath: PRIVACY_MODULE_PATH,
  defaultPath: PRIVACY_MODULE_PATH,
  hostRouteOf: (pathname) => pathname,

  pages: [
    {
      path: '/',
      component: PrivacyAppList,
      staticData: { pageTitle: () => akMT('privacyModule.title') },
    },
    {
      path: '$privacyProjectId/$tab',
      component: PrivacyAppDetails,
      staticData: { pageTitle: () => akMT('appDetails') },
    },
  ],
});
