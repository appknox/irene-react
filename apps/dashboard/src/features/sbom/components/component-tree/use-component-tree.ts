import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { sbomComponentQuery, sbomTreeRootsQuery } from '@/features/sbom/queries/sbom';

import { useLoadFailedToast } from './use-load-failed-toast';

/** The component the tree is narrowed to, on its details page. */
export interface SbomTreeFocus {
  componentId: string;
  /** The parent it was opened under; `'0'` or empty when it has none. */
  parentId: string;
}

/** The component a focused tree starts from: the parent, or the component when it has none. */
export const focusRootId = ({ componentId, parentId }: SbomTreeFocus) =>
  parentId && parentId !== '0' ? parentId : componentId;

/**
 * The roots of the tree: the scan's, a page at a time, or in focus mode the one
 * component it starts from.
 *
 * A refused request says so. A refused first page leaves nothing to draw; a
 * refused later page keeps the roots already read.
 *
 * @param fileId - The scan.
 * @param focus - The component to narrow to, if any.
 */
export function useComponentTree(fileId: string, focus?: SbomTreeFocus) {
  const roots = useInfiniteQuery({ ...sbomTreeRootsQuery(fileId), enabled: !focus });

  const focused = useQuery({
    ...sbomComponentQuery(focus ? focusRootId(focus) : ''),
    enabled: focus !== undefined,
  });

  const source = focus ? focused : roots;

  useLoadFailedToast(source.error);

  const loaded = roots.data?.pages.flatMap((page) => page.items) ?? [];
  const focusedRoots = focused.data ? [focused.data] : [];

  return {
    components: focus ? focusedRoots : loaded,
    isPending: source.isPending,
    /** Whether nothing could be read, so an empty tree is not one without components. */
    isRefused: source.isLoadingError,
    hasMore: !focus && roots.hasNextPage,
    isLoadingMore: roots.isFetchingNextPage,
    loadMore: () => void roots.fetchNextPage(),
  };
}
