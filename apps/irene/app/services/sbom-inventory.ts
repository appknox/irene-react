import Service, { service } from '@ember/service';
import { getOwner } from '@ember/owner';
import type RouterService from '@ember/routing/router-service';

import {
  inventoryAddressText,
  inventoryViewFromAddress,
  inventoryViewOf,
  openInventorySearch,
} from 'irene/utils/sbom-inventory-view';

import type InventoryController from 'irene/controllers/authenticated/dashboard/sbom/component-inventory';

const INVENTORY_ROUTE = 'authenticated.dashboard.sbom.component-inventory';

/**
 * Opens the SBOM component inventory for the rest of irene.
 *
 * React draws the page and changes its address without telling irene's router, which a link into
 * the page has to allow for.
 */
export default class SbomInventoryService extends Service {
  @service declare router: RouterService;
  @service('browser/window') declare window: Window;

  /**
   * Opens the inventory searched for a component, at the first page. The type and the page size
   * last chosen are kept.
   *
   * @param componentQuery - The text to search for.
   */
  openSearch(componentQuery: string): void {
    const query = inventoryAddressText(componentQuery);

    if (this.router.currentRouteName === INVENTORY_ROUTE) {
      this.#searchOpenPage(query);

      return;
    }

    this.router.transitionTo(INVENTORY_ROUTE, {
      queryParams: {
        component_query: query,
        // Ember would open the new search at the page the last one was left on
        ...(this.#controller?.component_offset && {
          component_offset: undefined,
        }),
      },
    });
  }

  get #controller() {
    return getOwner(this)?.lookup(
      'controller:authenticated/dashboard/sbom/component-inventory'
    ) as InventoryController | undefined;
  }

  /*
    The reader may have searched since irene opened the page, so the view is the address's. While
    irene still reads the page Back leads to, that is another page's, and the controller's is taken.
  */
  #searchOpenPage(query: string): void {
    const search = openInventorySearch(this.window.location);

    const queryParams = {
      ...(search === undefined
        ? inventoryViewOf(this.#controller ?? {})
        : inventoryViewFromAddress(search)),
      component_query: query,
      component_offset: undefined,
    };

    const isBelievedOpen = this.router.isActive(INVENTORY_ROUTE, {
      queryParams,
    });

    this.router.transitionTo(INVENTORY_ROUTE, { queryParams });

    // For the search the router believes is open that only gives up a Back still under way
    if (isBelievedOpen) {
      this.router.refresh(INVENTORY_ROUTE);
    }
  }
}

declare module '@ember/service' {
  interface Registry {
    'sbom-inventory': SbomInventoryService;
  }
}
