import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import type RouterService from '@ember/routing/router-service';

import type { PrivacyModuleAppListQueryParam } from 'irene/routes/authenticated/dashboard/privacy-module/index';

/** Which tab of the findings a row opens on, which is the one needing no scan of its own. */
const DEFAULT_TAB = 'trackers';

/** Every platform, which is what the list shows when none is chosen. */
const ALL_PLATFORMS = -1;

/** Each tab of the findings, by the route this app holds it under. */
const TAB_ROUTES: Record<string, string> = {
  trackers: 'authenticated.dashboard.privacy-module.app-details.index',
  'danger-perms': 'authenticated.dashboard.privacy-module.app-details.danger-perms',
  'server-locations': 'authenticated.dashboard.privacy-module.app-details.geo-location',
  pii: 'authenticated.dashboard.privacy-module.app-details.pii',
};

/** What the other app narrows the list to, and where in it the reader is. */
interface PrivacyAppListParams {
  limit: number;
  offset: number;
  query: string;
  platform: number;
}

export interface PrivacyModuleReactAppListSignature {
  Args: {
    /** What the list is narrowed to, as this app's address holds it. */
    queryParams: PrivacyModuleAppListQueryParam;
  };
}

/**
 * The privacy app list, drawn by the React app.
 *
 * The other app has no router of its own here, so it is handed a way to ask for a
 * screen rather than reaching for one. This app does the transition.
 *
 * What the list is narrowed to is this app's address too, so a reload or a shared
 * link opens on the same page of the same filtered list. It is handed over as
 * numbers, which is what that app reads, and comes back the same way.
 *
 * It is held here rather than read back off the address each time. This route
 * takes its query params in its model hook, which reads them once as the route
 * is entered; writing them is how the address is kept shareable, not how the
 * screen is told what to draw. Reading them back would leave the other app
 * showing a filter it had already dropped.
 */
export default class PrivacyModuleReactAppListComponent extends Component<PrivacyModuleReactAppListSignature> {
  @service declare router: RouterService;

  @tracked params: PrivacyAppListParams;

  constructor(owner: unknown, args: PrivacyModuleReactAppListSignature['Args']) {
    super(owner, args);

    const { app_limit, app_offset, app_query, app_platform } = args.queryParams;

    this.params = {
      limit: Number(app_limit),
      offset: Number(app_offset),
      query: app_query ?? '',
      platform: Number(app_platform),
    };
  }

  get props() {
    return {
      openApp: this.openApp,
      onParamsChange: this.changeParams,
      params: this.params,
    };
  }

  @action
  openApp(privacyProjectId: number, tab?: string) {
    const route = TAB_ROUTES[tab ?? DEFAULT_TAB] ?? TAB_ROUTES[DEFAULT_TAB];

    this.router.transitionTo(route as string, privacyProjectId);
  }

  /*
    An empty search and every platform are left out of the address rather than
    written as their defaults, so an untouched list has a clean one.
  */
  @action
  changeParams(params: PrivacyAppListParams) {
    const { limit, offset, query, platform } = params;

    this.params = params;

    this.router.transitionTo({
      queryParams: {
        app_limit: limit,
        app_offset: offset,
        app_query: query || null,
        app_platform: platform === ALL_PLATFORMS ? null : platform,
      },
    });
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::ReactAppList': typeof PrivacyModuleReactAppListComponent;
  }
}
