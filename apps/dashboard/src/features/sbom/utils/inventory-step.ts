import { defaultStringifySearch } from '@tanstack/react-router';

import { readTrail, saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';
import { sbomComponentInventoryCrumb } from '@/features/sbom/utils/crumbs';
import type { InventorySearch } from '@/features/sbom/utils/list-params';

/**
 * Leaves the inventory's search in its own step of the recorded trail, so "All
 * Components" returns to it from the page opened next, as irene's link does.
 *
 * Called as the inventory is left, since the drawn trail records itself again
 * on every render. A trail that does not end at the inventory is left as it is.
 * An inventory without a search leaves its bare address.
 *
 * @param search - The inventory's search params as it is left.
 */
export function recordInventorySearch(search: InventorySearch) {
  const { route, to } = sbomComponentInventoryCrumb();
  const trail = readTrail();
  const last = trail?.items.at(-1);

  if (trail?.route !== route || last?.route !== route) {
    return;
  }

  /* Written as the router writes its own address, which quotes a text that reads as a number. */
  const query = search.component_query ? defaultStringifySearch(search) : '';

  saveTrail(route, [...trail.items.slice(0, -1), { ...last, to: `${to}${query}` }]);
}
