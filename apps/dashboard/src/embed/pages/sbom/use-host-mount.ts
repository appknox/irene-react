import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { isScreenAddress } from './screen-addresses';

/** A component's insights, which the host mounts apart from every other page. */
const INSIGHTS_PAGE = /\/components\/[^/]+\/[^/]+\/insights\/?$/;

/** Whether the host mounts the screen again for a step between two pages, one of them the insights. */
const isAnotherMount = (mountedAt: string, pathname: string) =>
  mountedAt !== pathname && [mountedAt, pathname].some((page) => INSIGHTS_PAGE.test(page));

/**
 * Where the host mounted the screen, and whether it is taking it down.
 *
 * The host hears Back and Forward first and mounts the screen again for the
 * insights, but unmounts the one left a tick later, by when that one has heard
 * of the step too. It would read and draw the next page beside the mount that
 * is coming, so its page is taken down for the skeleton. Its listener is there
 * ahead of the screen's, being a layout effect, and `flushSync` takes the
 * screen's away before its turn.
 *
 * A host that leaves the screen up would have done nothing by the next tick;
 * the screen then opens the page the address names.
 *
 * Only a step between two addresses the screen draws is answered. Any other is
 * the host's, which may still be reading what its page waits for, and opening
 * the screen there would replace the address with the apps list's. The address
 * is asked again on the tick, since a second step may have changed it. The
 * skeleton then stays until the host is done or the reader steps back.
 *
 * @returns The pathname of the mount, and whether the screen is being left.
 */
export function useHostMount() {
  const [mount, setMount] = useState(() => ({
    mountedAt: window.location.pathname,
    isLeaving: false,
  }));

  const { mountedAt } = mount;

  useLayoutEffect(() => {
    let isLeaving = false;
    let reopening: ReturnType<typeof setTimeout> | undefined;

    const reopen = () => {
      const { pathname } = window.location;

      if (isScreenAddress(pathname)) {
        isLeaving = false;
        setMount({ mountedAt: pathname, isLeaving });
      }
    };

    const leaveForAnotherMount = () => {
      const { pathname } = window.location;

      if (!isScreenAddress(pathname) || !(isLeaving || isAnotherMount(mountedAt, pathname))) {
        return;
      }

      isLeaving = true;
      flushSync(() => setMount({ mountedAt, isLeaving }));
      clearTimeout(reopening);
      reopening = setTimeout(reopen, 0);
    };

    window.addEventListener('popstate', leaveForAnotherMount);

    return () => {
      window.removeEventListener('popstate', leaveForAnotherMount);
      clearTimeout(reopening);
    };
  }, [mountedAt]);

  return mount;
}
