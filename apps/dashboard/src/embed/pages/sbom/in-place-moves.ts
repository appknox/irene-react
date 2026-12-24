import { DASHBOARD_MAIN_SCROLL_CONTAINER_ID } from '@/layouts/dashboard-layout/scroll-container';

/** A component details address, the bare one included; group 1 is the component and parent. */
const COMPONENT_PAGE =
  /^(.*\/components\/([^/]+)\/([^/]+?))(?:\/(?:overview|vulnerabilities))?\/?$/;

/** The component and parent an address opens, or nothing for another page. */
function componentPageOf(pathname: string) {
  const [, page, componentId, parentId] = COMPONENT_PAGE.exec(pathname) ?? [];

  return page ? { page, componentId, parentId } : undefined;
}

/** A move to another address, seen from where the reader is and where the host is. */
interface ScreenMove {
  /** The pathname the reader is on. */
  from: string;
  to: string;
  /** The pathname the host mounted the screen at. */
  mountedAt: string;
  /** Whether the move leaves no history entry. */
  isReplace: boolean;
}

/**
 * Whether the screen makes a move itself, though the pathname changes.
 *
 * The host keeps one mount for a component and parent, and drops a request for
 * the page it believes it is on, so three moves of the same component stay:
 *
 * - to its other tab;
 * - to parent `0` in place of a parent it does not have, which replaces the
 *   entry, where the host could only push one;
 * - back to the component and parent the host mounted, which it still believes
 *   it is on after that replacement.
 *
 * @param move - The move.
 */
function staysOnScreen({ from, to, mountedAt, isReplace }: ScreenMove) {
  const here = componentPageOf(from);
  const next = componentPageOf(to);

  if (!here || !next || here.componentId !== next.componentId) {
    return false;
  }

  return (
    next.page === here.page ||
    next.page === componentPageOf(mountedAt)?.page ||
    (isReplace && next.parentId === '0')
  );
}

/**
 * Writes the address of a move the screen makes itself.
 *
 * Written ahead of the navigation, so `handOverCrossing` finds the page the
 * address names, as after Back. The entry's state names the address too: irene's
 * router writes no address its entry's state already names, so a state left over
 * from the last one would have it move without changing the address.
 *
 * @param address - The address.
 * @param isReplace - Whether it takes the place of the open entry.
 */
export function writeScreenAddress(address: string, isReplace: boolean) {
  const state = { ...window.history.state, path: address };

  if (isReplace) {
    window.history.replaceState(state, '', address);
  } else {
    window.history.pushState(state, '', address);
  }
}

/**
 * Prepares the screen to open an address, where the move is its own to make.
 *
 * Another component or parent opens at the top, as irene's `ScrollToTop` leaves
 * its own container; a change of tab leaves the reader where they are. The page
 * already open is named by the address, so nothing is written for it.
 *
 * @param to - The address.
 * @param opts - Where the host mounted the screen, and whether the move replaces.
 */
export function claimMove(to: string, opts: Pick<ScreenMove, 'mountedAt' | 'isReplace'>) {
  const from = window.location.pathname;

  if (from === to || !staysOnScreen({ from, to, ...opts })) {
    return;
  }

  writeScreenAddress(to, opts.isReplace);

  const main = document.getElementById(DASHBOARD_MAIN_SCROLL_CONTAINER_ID);

  if (main && componentPageOf(from)?.page !== componentPageOf(to)?.page) {
    main.scrollTop = 0;
  }
}
