import { useEffect } from 'react';

import { isAbortedRequest, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

/*
  A failed request leaves one error object, which every observer of its query
  sees and which the cache holds for later mounts, so it is said once.
*/
const announced = new WeakSet<Error>();

/** Says it of any failure but a rate limit, which its countdown tells. */
const sayLoadFailed = unlessRateLimited(() =>
  akNotify.error(akMT('sbomModule.componentsLoadFailed'))
);

/**
 * Says the components could not be loaded, once for each failed request. An
 * aborted request says nothing, and neither does a rate-limited one.
 *
 * @param error - The query's error, once its retries are spent.
 */
export function useLoadFailedToast(error: Error | null) {
  useEffect(() => {
    if (error && !isAbortedRequest(error) && !announced.has(error)) {
      announced.add(error);
      sayLoadFailed(error);
    }
  }, [error]);
}
