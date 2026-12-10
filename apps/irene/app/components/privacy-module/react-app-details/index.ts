import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import type RouterService from '@ember/routing/router-service';

export interface PrivacyModuleReactAppDetailsSignature {
  Args: {
    /** The app whose findings these are. */
    privacyProjectId: string;
  };
}

/** Each tab of the findings, by the route this app holds it under. */
const TAB_ROUTES = {
  trackers: 'authenticated.dashboard.privacy-module.app-details.index',
  'danger-perms': 'authenticated.dashboard.privacy-module.app-details.danger-perms',
  'server-locations': 'authenticated.dashboard.privacy-module.app-details.geo-location',
  pii: 'authenticated.dashboard.privacy-module.app-details.pii',
} as const;

/** Which tab a reader lands on, which is the one needing no scan of its own. */
const DEFAULT_TAB = 'trackers';

/**
 * One app's privacy findings, drawn by the React app inside this one.
 *
 * The tab comes from this app's address rather than being held by the other app, so each
 * tab keeps the address it has always had and can still be linked to. The component is
 * rendered once for all four tabs: changing tab transitions this app's route, which
 * re-renders this with a new tab rather than taking the other app down and putting it up.
 */
export default class PrivacyModuleReactAppDetailsComponent extends Component<PrivacyModuleReactAppDetailsSignature> {
  @service declare router: RouterService;

  get tab() {
    const current = this.router.currentRouteName;

    const match = Object.entries(TAB_ROUTES).find(([, route]) => route === current);

    return match?.[0] ?? DEFAULT_TAB;
  }

  get props() {
    return {
      privacyProjectId: this.args.privacyProjectId,
      tab: this.tab,
      onTabChange: this.changeTab,
    };
  }

  @action
  changeTab(tab: string) {
    const route = TAB_ROUTES[tab as keyof typeof TAB_ROUTES];

    if (route) {
      this.router.transitionTo(route, this.args.privacyProjectId);
    }
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::ReactAppDetails': typeof PrivacyModuleReactAppDetailsComponent;
  }
}
