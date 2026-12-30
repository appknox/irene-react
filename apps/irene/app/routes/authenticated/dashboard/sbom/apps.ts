import { service } from '@ember/service';
import type Transition from '@ember/routing/transition';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';

import {
  APPS_ADDRESS,
  appsViewFromAddress,
  takeSearchLeftAt,
} from 'irene/utils/sbom-list-view';

import type AppsController from 'irene/controllers/authenticated/dashboard/sbom/apps';

// Kept for the Ember list components, which nothing renders now and a later cleanup removes.
export interface SbomAppQueryParam {
  app_limit: string;
  app_offset: string;
  app_query: string;
  app_platform: string;
}

export default class AuthenticatedDashboardSbomAppsRoute extends AkBreadcrumbsRoute {
  @service('browser/window') declare window: Window;

  // The sidebar asks for the open list with other params, and React hears of no such move, so the
  // model is made again for it. A filter React writes is not heard here and makes none.
  queryParams = {
    app_limit: {
      refreshModel: true,
    },
    app_offset: {
      refreshModel: true,
    },
    app_query: {
      refreshModel: true,
    },
    app_platform: {
      refreshModel: true,
    },
  };

  // A new object each time irene is asked for the list, which the template keys the screen by.
  model() {
    return {};
  }

  /*
    React changes the address without telling the controller, and the "SCA" step and the sidebar
    open what the controller holds, so the filters are copied from where the list is left. A move
    from the list to itself already carries its own.
  */
  resetController(
    controller: AppsController,
    isExiting: boolean,
    transition: Transition
  ) {
    super.resetController(controller, isExiting, transition);

    if (!isExiting) {
      return;
    }

    const left = takeSearchLeftAt(this.window, APPS_ADDRESS);

    if (left !== undefined) {
      controller.setProperties(appsViewFromAddress(left));
    }
  }
}
