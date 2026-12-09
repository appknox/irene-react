import { service } from '@ember/service';
import type RouterService from '@ember/routing/router-service';

import { ScrollToTop } from 'irene/utils/scroll-to-top';
import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import type MeService from 'irene/services/me';
import type OrganizationService from 'irene/services/organization';

export default class AuthenticatedDashboardServiceAccountCreateRoute extends ScrollToTop(
  AkBreadcrumbsRoute
) {
  @service declare router: RouterService;
  @service declare me: MeService;
  @service declare organization: OrganizationService;

  queryParams = {
    duplicate: {
      refreshModel: true,
    },
  };

  get isPublicApiEnabled() {
    return this.organization.selected?.features?.public_apis;
  }

  get isOwnerOrAdmin() {
    return this.me.org?.get('is_owner') || this.me.org?.get('is_admin');
  }

  beforeModel() {
    if (this.isPublicApiEnabled && this.isOwnerOrAdmin) {
      return;
    }

    this.router.transitionTo('authenticated.dashboard.projects');
  }

  /*
    No model of its own. The screen this route draws is React's, and it reads the
    account being copied itself: a record fetched here would be a second read of the
    same thing, and the transition would wait on it before anything was drawn.
  */
}
