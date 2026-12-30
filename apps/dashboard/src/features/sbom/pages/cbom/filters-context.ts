import { createContext, use } from 'react';
import type { CryptoAssetFilters } from './hooks/use-crypto-asset-filters';

/** What the headers of the list need for the filters they hold. */
interface CryptoAssetFiltersContextValue {
  filters: CryptoAssetFilters;
  narrow: (filters: CryptoAssetFilters) => void;
}

/**
 * Carries the filters to the headers of the list.
 *
 * They do not go through the columns, because new columns make the table draw its headers
 * anew, which would close a filter's panel and lose the focus with each choice.
 */
export const CryptoAssetFiltersContext = createContext<CryptoAssetFiltersContextValue | null>(null);

/**
 * The filters of the list a header belongs to.
 *
 * @returns What the list is narrowed by, and the way to change it.
 * @throws When the header is drawn outside the list.
 */
export function useListFilters(): CryptoAssetFiltersContextValue {
  const context = use(CryptoAssetFiltersContext);

  if (context === null) {
    throw new Error('A header with a filter must be drawn inside the list of assets.');
  }

  return context;
}
