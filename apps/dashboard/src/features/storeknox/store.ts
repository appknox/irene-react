import { useEffect } from 'react';
import { createStore, useStore } from 'zustand';

import type { SkAppListSearch } from '@/features/storeknox/utils/list-params';
import type { ThirdPartyListSearch } from '@/features/storeknox/utils/third-party';

interface SkListSearchStore {
  inventory: SkAppListSearch | undefined;
  thirdParty: ThirdPartyListSearch | undefined;
  rememberInventory: (search: SkAppListSearch) => void;
  rememberThirdParty: (search: ThirdPartyListSearch) => void;
}

/**
 * The search each StoreKnox list was last showing: its page, page size, filters and search
 * text.
 *
 * A details page links back to the list it came from, and the params are kept out of the
 * details URL, so the list's own state is held here for the trip there and back. It lives as
 * long as the tab; a reload starts the list at its defaults.
 */
export const skListSearchStore = createStore<SkListSearchStore>((set) => ({
  inventory: undefined,
  thirdParty: undefined,
  rememberInventory: (inventory) => set({ inventory }),
  rememberThirdParty: (thirdParty) => set({ thirdParty }),
}));

/** Records the inventory list's search while it is on screen, for the pages that link back to it. */
export function useRememberInventoryListSearch(search: SkAppListSearch) {
  useEffect(() => skListSearchStore.getState().rememberInventory(search), [search]);
}

/** The inventory list's last search, or undefined if the list has not been opened in this tab. */
export function useInventoryListSearch() {
  return useStore(skListSearchStore, (state) => state.inventory);
}

/** Records the third-party list's search while it is on screen, for the details page's breadcrumb. */
export function useRememberThirdPartyListSearch(search: ThirdPartyListSearch) {
  useEffect(() => skListSearchStore.getState().rememberThirdParty(search), [search]);
}

/** The third-party list's last search, or undefined if the list has not been opened in this tab. */
export function useThirdPartyListSearch() {
  return useStore(skListSearchStore, (state) => state.thirdParty);
}
