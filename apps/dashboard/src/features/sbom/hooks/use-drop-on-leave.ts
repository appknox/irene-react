import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

/**
 * Drops queries from the cache when the caller unmounts, so the next opening
 * reads them afresh. A query something else still watches, or one being read
 * for the page that follows, is left alone.
 *
 * @param queryKeys - What to drop; fixed for the life of the caller.
 */
export function useDropOnLeave(...queryKeys: QueryKey[]) {
  const queryClient = useQueryClient();
  const [held] = useState(queryKeys);

  useEffect(
    () => () => {
      /* Queued past this commit, by when the leaving tree no longer watches its queries. */
      queueMicrotask(() => {
        for (const queryKey of held) {
          queryClient.removeQueries({ queryKey, type: 'inactive', fetchStatus: 'idle' });
        }
      });
    },
    [queryClient, held]
  );
}
