/*
  How a screen asks the host to open an address.

  A screen mounted inside the other app may span several of that app's own
  routes. Moving within one of them is this app's business and the address bar
  is simply written to match. Leaving it is not: the host has a route of its
  own to be on, a title to set and a navigation to light, so it is asked to make
  that move itself.

  The host hands in the way to ask when it mounts a screen; where it hands in
  nothing, there is nothing to ask and the screen writes the address itself.
*/

/**
 * The click a link handler reads, named by what it reads rather than by a
 * framework's own event, so this package stays free of one. Both React's
 * synthetic click and the DOM's own satisfy it.
 *
 * @interface LinkClick
 * @property {boolean} defaultPrevented - Whether something has already handled it.
 * @property {boolean} metaKey - Whether the meta key was held.
 * @property {boolean} ctrlKey - Whether the control key was held.
 * @property {boolean} shiftKey - Whether the shift key was held.
 * @property {boolean} altKey - Whether the alt key was held.
 * @property {number} button - Which button, where 0 is the primary one.
 */
interface LinkClick {
  defaultPrevented: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  button: number;
  preventDefault(): void;
}

/** What the host gave us to ask with, if anything. */
let askHost: ((address: string) => void) | undefined;

/**
 * Keeps what the host handed in at mount.
 *
 * @param onNavigate - The host's own way of opening an address, where it gave one.
 */
export function setHostNavigation(onNavigate?: (address: string) => void) {
  askHost = onNavigate;
}

/**
 * Asks the host to open an address.
 *
 * @param address - Where to go, as the browser would show it.
 * @returns Whether there was a host to ask.
 */
export function requestHostNavigation(address: string) {
  if (!askHost) {
    return false;
  }

  askHost(address);

  return true;
}

/**
 * A click handler for a link to a page this screen's own router does not hold.
 *
 * The link stays an anchor, so its address is real: it can be copied, and a
 * click with a modifier or the middle button opens it in a tab of its own as
 * any link would. A plain click is handed to the host where there is one, and
 * the document is then never fetched again; standing alone, with no host to
 * ask, the anchor is followed as it is.
 *
 * @param address - Where the link goes, as the browser would show it.
 * @returns The handler to give the anchor.
 */
export function openThroughHost(address: string) {
  return (event: LinkClick) => {
    const opensElsewhere =
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0;

    if (opensElsewhere) {
      return;
    }

    if (requestHostNavigation(address)) {
      event.preventDefault();
    }
  };
}
