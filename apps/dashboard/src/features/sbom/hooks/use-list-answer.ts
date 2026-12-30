import { useEffect, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

/** A paginated list's query, as far as its answer is read here. */
type ListQuery = Pick<
  UseQueryResult<{ count: number }>,
  'data' | 'error' | 'isFetchedAfterMount' | 'isLoadingError' | 'isPlaceholderData'
>;

/** Says why a page was refused, except for a rate limit, which its countdown tells. */
const sayRefused = unlessRateLimited((error: unknown, refusal?: string) =>
  akNotify.error(refusal ?? getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
);

/**
 * How many rows a list has, and whether its page was refused, which is said in
 * a toast.
 *
 * A refused page brings no count, so the one of the pages before it stands, and
 * the reader can turn to another page. An error the cache kept from before this
 * query was asked here is not said again.
 *
 * @param list - The query of the page being shown.
 * @param listKey - What tells one list from another whatever its page; the count starts over with it.
 * @param refusal - What the toast says of every refusal, in place of the server's own reason.
 */
export function useListAnswer(list: ListQuery, listKey: string, refusal?: string) {
  const { data, error, isFetchedAfterMount, isLoadingError, isPlaceholderData } = list;
  const [held, setHeld] = useState({ listKey, total: 0 });
  let total = held.listKey === listKey ? held.total : 0;

  if (data && !isPlaceholderData) {
    total = data.count;
  }

  if (held.listKey !== listKey || held.total !== total) {
    setHeld({ listKey, total });
  }

  useEffect(() => {
    if (error && isFetchedAfterMount) {
      sayRefused(error, refusal);
    }
  }, [error, isFetchedAfterMount, refusal]);

  return { total, isRefused: isLoadingError };
}
