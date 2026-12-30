import { useEffect, useEffectEvent } from 'react';
import { isAddressOf } from './host-crossing';

/**
 * Runs as Back or Forward leaves a page, before irene hears of the step.
 *
 * irene reads what a page was left at from its address, but after a step that
 * is already another page's, so React leaves it for irene elsewhere. irene's
 * listener is on the window first; this one hears in the capture phase, which
 * comes before it. A step to another view of the same page is not a leave.
 *
 * @param pathname - The page.
 * @param onLeave - Leaves what the page is narrowed to.
 */
export function useSteppedAway(pathname: string, onLeave: () => void) {
  const leave = useEffectEvent(() => {
    if (!isAddressOf(pathname)) {
      onLeave();
    }
  });

  useEffect(() => {
    const hear = () => leave();

    window.addEventListener('popstate', hear, { capture: true });

    return () => window.removeEventListener('popstate', hear, { capture: true });
  }, []);
}
