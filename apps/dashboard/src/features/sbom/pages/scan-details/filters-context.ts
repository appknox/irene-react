import { createContext, use } from 'react';

import type { ScanDetailsParams } from '@/features/sbom/utils/list-params';
import type { ScanDetailsChange } from '@/features/sbom/utils/scan-details-changes';

/** What the column filters read and write. */
export interface ScanFiltersContextValue {
  params: ScanDetailsParams;
  onChange: (change: ScanDetailsChange) => void;
}

/*
  The table builds a column's header as a component from its column definition, so a
  filter given its value as a prop would rebuild the columns and remount the open
  panel on every render.
*/
export const ScanFiltersContext = createContext<ScanFiltersContextValue | null>(null);

/**
 * The filters of the list a column header belongs to.
 *
 * @throws When the header is drawn outside the component list.
 */
export function useScanFilters(): ScanFiltersContextValue {
  const context = use(ScanFiltersContext);

  if (context === null) {
    throw new Error('A column filter must be drawn inside the component list.');
  }

  return context;
}
