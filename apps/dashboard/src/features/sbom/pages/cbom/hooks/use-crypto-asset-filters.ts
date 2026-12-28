import { useEffect, useRef, useState } from 'react';
import type { ApiCryptoAssetListRequest } from '@irene/api/services/sbom';

/** What the list may be narrowed by. */
export type CryptoAssetFilters = Omit<ApiCryptoAssetListRequest, 'limit' | 'offset'>;

/** How many rows the other tabs of this page open on. */
export const DEFAULT_PAGE_SIZE = 25;

/* How long typing has to stop for before it is searched for, as on the other tabs. */
const SEARCH_DELAY_MS = 500;

const FIRST_PAGE: ApiCryptoAssetListRequest = { limit: DEFAULT_PAGE_SIZE, offset: 0 };

/**
 * Which page of the list is open, and what it is narrowed by.
 *
 * Narrowing goes back to the first page, because the page it was on may not exist in what is
 * left. The search field is held apart from the request, which follows once the typing stops.
 *
 * @returns The request to make, what the search field reads, and the ways to change either.
 */
export function useCryptoAssetFilters() {
  const [request, setRequest] = useState(FIRST_PAGE);
  const [searchText, setSearchText] = useState('');
  const pendingSearch = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(pendingSearch.current), []);

  const narrow = (filters: CryptoAssetFilters) =>
    setRequest((current) => ({ ...current, ...filters, offset: 0 }));

  const search = (text: string) => {
    setSearchText(text);
    clearTimeout(pendingSearch.current);

    pendingSearch.current = setTimeout(
      () => narrow({ q: text.trim() || undefined }),
      SEARCH_DELAY_MS
    );
  };

  const clear = () => {
    clearTimeout(pendingSearch.current);
    setSearchText('');
    setRequest(({ limit }) => ({ limit, offset: 0 }));
  };

  const openPage = (page: Pick<ApiCryptoAssetListRequest, 'limit' | 'offset'>) =>
    setRequest((current) => ({ ...current, ...page }));

  return { request, searchText, narrow, search, clear, openPage };
}
