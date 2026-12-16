import { ScrollToTop } from 'irene/utils/scroll-to-top';
import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';

export type StoreReleaseReadinessFindingRouteModel = {
  findingId: string;
  scanId: string;
};

/**
 * One finding, which the React screen draws. That screen reads the finding and
 * sends one that no longer exists back to its scan, so this route only names
 * the two for the trail.
 */
export default class AuthenticatedDashboardStoreReleaseReadinessFindingRoute extends ScrollToTop(
  AkBreadcrumbsRoute
) {
  model(params: {
    scan_id: string;
    finding_id: string;
  }): StoreReleaseReadinessFindingRouteModel {
    return { findingId: params.finding_id, scanId: params.scan_id };
  }
}
