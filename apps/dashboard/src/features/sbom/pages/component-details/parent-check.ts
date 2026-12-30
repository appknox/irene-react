import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { isRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import type { SbomComponent } from '@irene/api/services/sbom';

import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { sbomParentsQuery } from '@/features/sbom/queries/sbom';

/* The redirect to parent 0 checks again; one id keeps the two from stacking. */
const NOT_FOUND_TOAST_ID = 'sbom-parent-component-not-found';

/** What the address says about the component whose parent is checked. */
interface ParentCheckTarget {
  component: SbomComponent;
  /** The parent in the address; `'0'` for none. */
  parentId: string;
  /** The SBOM project and scan of the component's records. */
  projectId: string;
  fileId: string;
}

/**
 * Reads a component's parents and checks the one in the address against them.
 * A parent that is not one of them, or parents that cannot be read, say so and
 * open the component under parent `0`, replacing the entry so that Back does
 * not return to the bad address. Parents that a rate limit kept from being read
 * say nothing about the address, so the parent in it is kept.
 *
 * @param target - The component, the parent asked for and where they are.
 * @returns The parents, the one the tree starts from, the others to list and
 *   whether the check is still going.
 */
export function useParentCheck({ component, parentId, projectId, fileId }: ParentCheckTarget) {
  const navigation = useSbomNavigation();
  const componentId = component.id;

  const parents = useQuery({
    ...sbomParentsQuery(componentId),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnReconnect: false,
  });

  const isSettled = parents.isFetchedAfterMount;
  const list = parents.isError ? [] : (parents.data ?? []);

  /* The route has both ids, so the first test is never false; it guards against an empty id. */
  const isVerified =
    Boolean(componentId && parentId) &&
    !parents.isError &&
    (parentId === '0' || list.some((parent) => parent.id === parentId));

  const isRejected = isSettled && !isVerified && !isRateLimited(parents.error);
  const hasSaid = useRef(false);

  useEffect(() => {
    if (!isRejected || hasSaid.current) {
      return;
    }

    hasSaid.current = true;
    akNotify.error(akMT('sbomModule.parentComponentNotFound'), { id: NOT_FOUND_TOAST_ID });

    /* Already on 0 there is nowhere else to go, and going would loop. */
    if (parentId !== '0') {
      navigation.open(
        {
          page: 'componentDetails',
          tab: 'overview',
          projectId,
          fileId,
          componentId,
          parentId: '0',
        },
        { replace: true }
      );
    }
  }, [isRejected, parentId, projectId, fileId, componentId, navigation]);

  /* A component that is not a dependency is its own root; under 0 the first parent is. */
  const chosenParentId = parentId === '0' ? list[0]?.id : parentId;
  const rootParentId = component.isDependency ? chosenParentId : undefined;

  return {
    isChecking: !isSettled || (isRejected && parentId !== '0'),
    rootParentId: rootParentId ?? '0',
    otherParents: list.filter((parent) => parent.id !== rootParentId),
    hasMultipleParents: list.length > 1,
  };
}
