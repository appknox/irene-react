import { useEffect } from 'react';

/*
  Who draws the wait, and for how long.

  A screen drawn inside the host is handed a placeholder the host already has up: the
  host put it there when its own route was entered, long before this app's bundle
  arrived. A screen that still has to read something therefore draws nothing of its own —
  a second placeholder under the host's is two loaders, one after the other — and instead
  holds the host's until it has content.

  A screen standing alone has no such placeholder, so it draws its own as usual.

  The host's placeholder comes down once the screen it mounted has content, so a
  page opened after that draws its own wait.
*/

/** Whether the host is keeping a placeholder up for the screen being drawn. */
let hostDraws = false;

/** Whether the host has taken its placeholder down. */
let hostPlaceholderIsDown = false;

/** How many parts of the screen are still reading what they need. */
let holds = 0;

/** What to call once nothing is holding the wait any more. */
let reportReady: (() => void) | undefined;

/**
 * Records whether the host draws the wait for this screen.
 *
 * @param draws - Whether the host handed in a way to say the screen has content.
 */
export function setHostDrawsTheWait(draws: boolean) {
  hostDraws = draws;
  hostPlaceholderIsDown = false;
  holds = 0;
  reportReady = undefined;
}

/** Records that the host has taken its placeholder down. */
export function markHostPlaceholderDown() {
  hostPlaceholderIsDown = true;
}

/** Whether the host still has a placeholder up, which is when a screen draws none of its own. */
export function hostDrawsTheWait() {
  return hostDraws && !hostPlaceholderIsDown;
}

/** Whether anything is still holding the wait open. */
export function isScreenHeld() {
  return holds > 0;
}

/**
 * Keeps the wait open until the screen has what it needs.
 *
 * @param onCleared - Called once the last hold is released.
 */
export function onHoldsCleared(onCleared: () => void) {
  reportReady = onCleared;

  return () => {
    reportReady = undefined;
  };
}

/**
 * Holds the wait open until the returned function is called.
 *
 * For a wait that is not a render away from ending — a router drawing its first
 * page, say — where a hook would report ready before anything is on screen.
 *
 * @returns What releases the hold.
 */
export function holdScreen() {
  holds += 1;

  let held = true;

  return () => {
    if (!held) {
      return;
    }

    held = false;
    holds -= 1;

    if (holds === 0) {
      reportReady?.();
    }
  };
}

/**
 * Holds the wait open while a screen reads something.
 *
 * Held from the screen's own effect, which runs before the one that reports the
 * screen ready, so the report waits for it.
 *
 * @param isWaiting - Whether the screen is still reading.
 */
export function useHoldScreenWhile(isWaiting: boolean) {
  useEffect(() => {
    if (!isWaiting) {
      return;
    }

    holds += 1;

    return () => {
      holds -= 1;

      if (holds === 0) {
        reportReady?.();
      }
    };
  }, [isWaiting]);
}
