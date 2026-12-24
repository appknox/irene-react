import { useInfiniteQuery } from '@tanstack/react-query';

import { sbomTreeChildrenQuery } from '@/features/sbom/queries/sbom';

import { useLoadFailedToast } from './use-load-failed-toast';

/**
 * The dependencies of one node, read once it is open. A refused request says
 * so; closing and opening the node again asks again.
 *
 * @param componentId - The node's component.
 * @param isExpanded - Whether the node is open.
 */
export function useNodeChildren(componentId: string, isExpanded: boolean) {
  const query = useInfiniteQuery({
    ...sbomTreeChildrenQuery(componentId),
    enabled: isExpanded,
  });

  useLoadFailedToast(query.error);

  return {
    items: query.data?.pages.flatMap((page) => page.items) ?? [],
    hasMore: query.hasNextPage,
    isLoading: query.isLoading || query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  };
}
