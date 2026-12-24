import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { Key } from 'react-aria-components/Tree';

import { sbomKeys } from '@/features/sbom/queries/keys';

/** The nodes of the dependency tree that are open, held above the tree. */
export interface TreeExpansion {
  expandedKeys: Set<Key>;
  setExpandedKeys: (keys: Set<Key>) => void;
  /** Whether any node is open. */
  canCollapse: boolean;
  collapseAll: () => void;
}

/**
 * Which nodes are open. It lives above the tabs, as in irene, so the toolbar
 * can collapse them all and a visit to the list or the AI-BOM keeps them.
 *
 * Collapsing everything also forgets the loaded dependencies, as irene empties
 * each root's children, so a node opened again starts from its first page.
 * Leaving the page forgets the whole tree, so it is read afresh next time, as
 * irene's is.
 *
 * @param fileId - The scan the tree is of.
 */
export function useTreeExpansion(fileId: string): TreeExpansion {
  const queryClient = useQueryClient();

  const [expandedKeys, setExpandedKeys] = useState<Set<Key>>(() => new Set());

  useEffect(
    () => () => {
      /* Queued past this commit, by when the leaving tree no longer watches its queries. */
      queueMicrotask(() => {
        for (const queryKey of sbomKeys.tree(fileId)) {
          queryClient.removeQueries({ queryKey, type: 'inactive' });
        }
      });
    },
    [queryClient, fileId]
  );

  const collapseAll = () => {
    setExpandedKeys(new Set());
    queryClient.removeQueries({ queryKey: sbomKeys.treeChildrenAll() });
  };

  return { expandedKeys, setExpandedKeys, canCollapse: expandedKeys.size > 0, collapseAll };
}
