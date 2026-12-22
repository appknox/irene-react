import Route from '@ember/routing/route';
import { service } from '@ember/service';
import type RouterService from '@ember/routing/router-service';

import { ScrollToTop } from 'irene/utils/scroll-to-top';
import type OrganizationService from 'irene/services/organization';
import type MeService from 'irene/services/me';

export default class AuthenticatedDashboardSubscriptionRoute extends ScrollToTop(
  Route
) {
  @service declare organization: OrganizationService;
  @service declare router: RouterService;
  @service declare me: MeService;

  get selectedOrg() {
    return this.organization.selected;
  }

  beforeModel() {
    const isOwner = this.me.org?.is_owner;

    // Redirect if subscription page is not enabled or user is not owner
    if (!this.selectedOrg?.showSubscription || !isOwner) {
      this.router.transitionTo('authenticated.dashboard.projects');
    }
  }
}
