import { useEffect, type PropsWithChildren } from 'react';
import { isScreenHeld, markHostPlaceholderDown, onHoldsCleared } from './screen-wait';

interface ReadySignalProps {
  onReady: () => void;
}

/**
 * Tells the host the screen has something to show.
 *
 * It sits inside the boundary that holds the screen back, so it mounts only
 * once the screen has resolved — its code fetched and the organization read.
 * A screen that still has something of its own to read holds the wait open,
 * and the host is told once that is done. Either way one placeholder covers
 * the whole wait instead of each app drawing its own.
 *
 * The host is told a frame later, once the screen has been painted. An effect
 * runs before the browser draws anything, so telling it there would take the
 * placeholder down while the screen it stands for is still unpainted — which
 * is a blank page for a frame.
 *
 * @param props.onReady - Called once the screen has content. Called again on
 * a later render, so it must do nothing the second time.
 * @param props.children - The screen.
 */
export function ReadySignal({ onReady, children }: Readonly<PropsWithChildren<ReadySignalProps>>) {
  useEffect(() => {
    let painted: number | undefined;

    const reportOncePainted = () => {
      painted = window.requestAnimationFrame(() => {
        /*
          Checked again a frame later: the page the router has just drawn may have started
          reading something of its own, and the host's placeholder stays up for that too.
        */
        if (!isScreenHeld()) {
          /* From here the host has nothing up, so a page opened next draws its own wait. */
          markHostPlaceholderDown();
          onReady();
        }
      });
    };

    const stopWaiting = isScreenHeld() ? onHoldsCleared(reportOncePainted) : undefined;

    if (!stopWaiting) {
      reportOncePainted();
    }

    return () => {
      stopWaiting?.();

      if (painted !== undefined) {
        window.cancelAnimationFrame(painted);
      }
    };
  }, [onReady]);

  return children;
}
