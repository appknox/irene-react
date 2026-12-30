import { useEffect, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

/** A paginated list's query, as far as its answer is read here. */
type ListQuery = Pick<
  UseQueryResult<{ count: number }>,
  'data' | 'error' | 'isFetchedAfterMount' | 'isLoadingError' | 'isPlaceholderData'
>;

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
 */
export function useListAnswer(list: ListQuery, listKey: string) {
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
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    }
  }, [error, isFetchedAfterMount]);

  return { total, isRefused: isLoadingError };
}
