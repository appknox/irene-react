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

interface ScreenWait {
  /** How many parts of the screen are still reading what they need. */
  holds: number;

  /**
   * What to call once nothing is holding the wait any more.
   *
   * More than one, because a screen left before it started asks for its report
   * on the next screen's wait, and must neither replace nor remove that one's.
   */
  reports: Set<() => void>;
}

/** The wait of a screen nothing has been held for yet. */
const createWait = (): ScreenWait => ({ holds: 0, reports: new Set() });

/**
 * The wait of the screen mounted last.
 *
 * Each screen gets one of its own. The host takes a screen down a tick after it
 * leaves it, when the next one has already started, so what the old screen
 * releases must not count against the new one.
 */
let wait = createWait();

/** Releases one hold of a wait, and reports once it was the last. */
function releaseHold(held: ScreenWait) {
  held.holds -= 1;

  if (held.holds === 0) {
    held.reports.forEach((report) => report());
  }
}

/**
 * Records whether the host draws the wait for this screen.
 *
 * @param draws - Whether the host handed in a way to say the screen has content.
 */
export function setHostDrawsTheWait(draws: boolean) {
  hostDraws = draws;
  hostPlaceholderIsDown = false;
  wait = createWait();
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
  return wait.holds > 0;
}

/**
 * Keeps the wait open until the screen has what it needs.
 *
 * @param onCleared - Called once the last hold is released.
 */
export function onHoldsCleared(onCleared: () => void) {
  const reported = wait;

  reported.reports.add(onCleared);

  return () => {
    reported.reports.delete(onCleared);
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
  const held = wait;
  let isReleased = false;

  held.holds += 1;

  return () => {
    if (isReleased) {
      return;
    }

    isReleased = true;
    releaseHold(held);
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

    const held = wait;

    held.holds += 1;

    return () => releaseHold(held);
  }, [isWaiting]);
}
