import type Controller from '@ember/controller';
import type Transition from '@ember/routing/transition';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';

export interface StoreReleaseReadinessIndexQueryParam {
  app_limit: string;
  app_offset: string;
  app_query: string;
  app_platform: string;
  app_rejection_risk: string;
}

/**
 * The scan list, which the React screen draws. That screen reads the search, the
 * filters and the page off the address and writes them back itself, so this
 * route loads nothing for it. The params stay declared so this app still counts
 * them as the route's own when it builds or reads the address; nothing refreshes
 * on them, since there is no model left to refresh.
 */
export default class AuthenticatedDashboardStoreReleaseReadinessIndexRoute extends AkBreadcrumbsRoute {
  queryParams = {
    app_limit: {},
    app_offset: {},
    app_query: {},
    app_platform: {},
    app_rejection_risk: {},
  };

  /**
   * Clears the params on leaving the list, so a link back to it does not bring
   * back a filter the reader has since cleared.
   *
   * The React screen rewrites the address behind this app's router, so the
   * controller still holds the params the list was first opened with, and a
   * sticky param would be written back into the next link to the list.
   */
  resetController(
    controller: Controller,
    isExiting: boolean,
    transition: Transition
  ) {
    super.resetController(controller, isExiting, transition);

    if (isExiting) {
      controller.setProperties({
        app_limit: undefined,
        app_offset: undefined,
        app_query: undefined,
        app_platform: undefined,
        app_rejection_risk: undefined,
      });
    }
  }
}
