import Route from '@ember/routing/route';

import { ScrollToTop } from 'irene/utils/scroll-to-top';

/* The React screen reads the license and the organization it belongs to itself. */
export default class AuthenticatedDashboardBillingRoute extends ScrollToTop(
  Route
) {}
