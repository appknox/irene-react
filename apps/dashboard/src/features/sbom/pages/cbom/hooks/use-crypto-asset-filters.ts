import { useEffect, useRef, useState } from 'react';
import type { ApiCryptoAssetListRequest } from '@irene/api/services/sbom';

/** What the list may be narrowed by. */
export type CryptoAssetFilters = Omit<ApiCryptoAssetListRequest, 'limit' | 'offset'>;

/** How many rows the other tabs of this page open on. */
export const DEFAULT_PAGE_SIZE = 25;

/** How many rows a page can be set to hold. */
export const PAGE_SIZES: readonly number[] = [10, DEFAULT_PAGE_SIZE, 50];

/* How long typing has to stop for before it is searched for, as on the other tabs. */
const SEARCH_DELAY_MS = 500;

/**
 * Which page of the list is open, and what it is narrowed by.
 *
 * Narrowing goes back to the first page, because the page it was on may not exist in what is
 * left. The search field is held apart from the request, which follows once the typing stops.
 *
 * @param openedOn - What the address of the list has. Only the first one counts: from then on
 *   the address follows the list.
 * @param onRequestChange - Called with each change, for the address.
 * @returns The request to make, what the search field reads, and the ways to change either.
 */
export function useCryptoAssetFilters(
  openedOn: ApiCryptoAssetListRequest,
  onRequestChange: (request: ApiCryptoAssetListRequest) => void
) {
  const [request, setRequest] = useState(openedOn);
  const [searchText, setSearchText] = useState(openedOn.q ?? '');
  const inAddress = useRef(request);
  const pendingSearch = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(pendingSearch.current), []);

  useEffect(() => {
    if (request !== inAddress.current) {
      inAddress.current = request;
      onRequestChange(request);
    }
  }, [request, onRequestChange]);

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
