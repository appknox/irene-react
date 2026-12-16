import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useCallback } from 'react';

import {
  LIST_SEARCH_DEFAULTS,
  listSearchSchema,
} from '@/features/store-release-readiness/schemas/list-search';

import { storeReleaseReadinessKeys } from '@/features/store-release-readiness/queries/store-release-readiness';
import type { FileRouteTypes } from '@/routeTree.gen';

/**
 * The scan list's route id, checked against this app's generated route ids.
 *
 * The embedded screen builds the same signed-in route and base path, so its
 * list carries this id too and one check serves both routers.
 */
const LIST_ROUTE_ID =
  '/_authenticated/dashboard/store-release-readiness/' satisfies FileRouteTypes['id'];

/**
 * A function that reads the scan list again once an upload has completed.
 *
 * It does so only while the scan list is the page open and none of its query,
 * platform or rejection-risk filters is set: a filtered list
 * would change under the person narrowing it. The page and its size do not
 * count as filters.
 *
 * @returns A function to call when a submission completes.
 */
export function useRefreshScansAfterUpload() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useCallback(() => {
    const listMatch = router.state.matches.find((match) => match.routeId === LIST_ROUTE_ID);

    if (!listMatch) {
      return;
    }

    const search = listSearchSchema.parse(listMatch.search);

    const isFiltered =
      search.app_query !== LIST_SEARCH_DEFAULTS.app_query ||
      search.app_platform !== LIST_SEARCH_DEFAULTS.app_platform ||
      search.app_rejection_risk !== LIST_SEARCH_DEFAULTS.app_rejection_risk;

    if (!isFiltered) {
      queryClient.invalidateQueries({ queryKey: storeReleaseReadinessKeys.scans() });
    }
  }, [router, queryClient]);
}
