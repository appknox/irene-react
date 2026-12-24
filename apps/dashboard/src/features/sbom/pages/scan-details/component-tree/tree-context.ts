import { createContext, use } from 'react';
import type { Key } from 'react-aria-components/Tree';

import type { SbomComponent } from '@irene/api/services/sbom';

/** What every row of one tree shares. */
export interface SbomTreeShared {
  /** The box the tree scrolls in. */
  box: HTMLElement | null;
  expandedKeys: Set<Key>;
  /** Whether some node's dependencies are being read. */
  isLoadingChildren: boolean;
  /** Whether the scan has a reachability record. */
  showReachability: boolean;
  /** The key of the focused component's row, in focus mode. */
  highlightedKey: string | null;
  /** Opens a component's details under the parent given. */
  onOpen: (component: SbomComponent, parentId: string) => void;
}

export const SbomTreeContext = createContext<SbomTreeShared | null>(null);

/**
 * What the rows of this tree share.
 *
 * @throws When no tree is above the row.
 */
export function useSbomTree(): SbomTreeShared {
  const shared = use(SbomTreeContext);

  if (shared === null) {
    throw new Error('A tree row needs a SbomComponentTree above it.');
  }

  return shared;
}
