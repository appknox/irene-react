import { action } from '@ember/object';
import { service } from '@ember/service';
import type Transition from '@ember/routing/transition';

import {
  inventoryViewFromAddress,
  openInventorySearch,
} from 'irene/utils/sbom-inventory-view';

import SbomTrailRoute from 'irene/utils/sbom-trail-route';
import type InventoryController from 'irene/controllers/authenticated/dashboard/sbom/component-inventory';

// Kept for the Ember inventory component, which nothing renders now and a later cleanup removes.
export interface SbomComponentInventoryQueryParam {
  component_limit: string;
  component_offset: string;
  component_query: string;
  component_type: string;
}

export default class AuthenticatedDashboardSbomComponentInventoryRoute extends SbomTrailRoute {
  @service('browser/window') declare window: Window;

  // The search React left in the recorded step ahead of Back or Forward
  #steppedFrom?: string;

  queryParams = {
    component_limit: {
      refreshModel: true,
    },
    component_offset: {
      refreshModel: true,
    },
    component_query: {
      refreshModel: true,
    },
    component_type: {
      refreshModel: true,
    },
  };

  // A new object each time irene is asked for the page, which the template keys the screen by.
  model() {
    return {};
  }

  /*
    Read as the step begins: while irene reads the next page, the screen left up may draw it, and
    the recorded trail is then that page's.
  */
  @action
  willTransition() {
    const isStep = openInventorySearch(this.window.location) === undefined;

    this.#steppedFrom = isStep
      ? (this.bCS.recordedStepSearch(this.routeName) ?? this.#steppedFrom)
      : undefined;

    return true;
  }

  /*
    React changes the address without telling the controller, and the trail's step and the next link
    to the page open what the controller holds. While the address is still this page's (irene writes
    the next one after leaving) the view is copied from there. After Back or Forward it is another
    page's, and is copied from the recorded step, where React leaves it ahead of irene. Ember calls
    no `willTransition` for a Back pressed while a link is still opening its page, so the step is
    then read here.
  */
  resetController(
    controller: InventoryController,
    isExiting: boolean,
    transition: Transition
  ) {
    super.resetController(controller, isExiting, transition);

    if (!isExiting) {
      return;
    }

    const left =
      openInventorySearch(this.window.location) ??
      this.#steppedFrom ??
      this.bCS.recordedStepSearch(this.routeName);

    this.#steppedFrom = undefined;

    if (left !== undefined) {
      controller.setProperties(inventoryViewFromAddress(left));
    }
  }
}
