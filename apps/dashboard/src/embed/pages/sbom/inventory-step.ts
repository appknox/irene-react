import { useEffect, useEffectEvent } from 'react';
import type { z } from 'zod';

import { recordInventorySearch } from '@/features/sbom/utils/inventory-step';
import { sbomPath } from '@/features/sbom/utils/paths';
import type { inventorySearchSchema } from '@/features/sbom/utils/inventory-search-schema';

import { isAddressOf } from './host-crossing';

/** The inventory's search params, as its route reads them off the address. */
type InventorySearch = z.output<typeof inventorySearchSchema>;

/** What the inventory was last narrowed to, for as long as the document lives. */
let lastSearch: InventorySearch = {};

/**
 * The search the inventory was last left at, which the apps list opens it at again.
 *
 * Forgotten on a reload, as irene's own router forgets the params it remembers.
 */
export const rememberedInventorySearch = () => lastSearch;

/**
 * Remembers the inventory's search, and leaves it in the recorded trail ahead of Back and Forward.
 *
 * irene is not told as the reader searches. It reads the address where it makes
 * the move itself, but after Back or Forward that is already another page's, so
 * its inventory route reads the recorded step instead, for "All Components" and
 * for the search the page opens at next. irene's listener is on the window
 * first, so this one hears in the capture phase, which comes before it.
 *
 * @param search - The search params of the open inventory.
 */
export function useInventoryStep(search: InventorySearch) {
  const recordAsLeft = useEffectEvent(() => {
    if (!isAddressOf(sbomPath({ page: 'inventory' }))) {
      recordInventorySearch(search);
    }
  });

  useEffect(() => {
    lastSearch = search;
  }, [search]);

  useEffect(() => {
    const record = () => recordAsLeft();

    window.addEventListener('popstate', record, { capture: true });

    return () => window.removeEventListener('popstate', record, { capture: true });
  }, []);
}
