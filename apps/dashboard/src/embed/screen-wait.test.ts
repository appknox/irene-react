import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  holdScreen,
  hostDrawsTheWait,
  isScreenHeld,
  markHostPlaceholderDown,
  onHoldsCleared,
  setHostDrawsTheWait,
  useHoldScreenWhile,
} from './screen-wait';

describe('who draws the wait', () => {
  beforeEach(() => {
    setHostDrawsTheWait(false);
  });

  it('leaves the wait to a screen standing alone', () => {
    expect(hostDrawsTheWait()).toBe(false);
  });

  it('leaves it to the host while the host still has a placeholder up', () => {
    setHostDrawsTheWait(true);

    expect(hostDrawsTheWait()).toBe(true);
  });

  /*
    The host's placeholder stands for the screen it mounted and comes down once that
    screen has content. A page opened after that — a row of a list leading to the page
    about it — has nothing of the host's over it, so it must draw its own wait rather
    than leave the reader on a blank screen.
  */
  it('hands it back to the screen once the host has taken its placeholder down', () => {
    setHostDrawsTheWait(true);
    markHostPlaceholderDown();

    expect(hostDrawsTheWait()).toBe(false);
  });

  it('leaves it to the host again when the host mounts another screen', () => {
    setHostDrawsTheWait(true);
    markHostPlaceholderDown();

    setHostDrawsTheWait(true);

    expect(hostDrawsTheWait()).toBe(true);
  });
});

describe('holding the wait open', () => {
  beforeEach(() => {
    setHostDrawsTheWait(true);
  });

  it('is held until the last hold is released', () => {
    const release = holdScreen();
    const releaseAnother = holdScreen();

    release();

    expect(isScreenHeld()).toBe(true);

    releaseAnother();

    expect(isScreenHeld()).toBe(false);
  });

  it('reports once nothing is holding it any more', () => {
    let cleared = 0;

    onHoldsCleared(() => {
      cleared += 1;
    });

    const release = holdScreen();

    release();

    expect(cleared).toBe(1);
  });

  it('releases a hold once, however many times it is called', () => {
    const release = holdScreen();

    release();
    release();

    expect(isScreenHeld()).toBe(false);
  });
});

describe('stopping the report', () => {
  beforeEach(() => {
    setHostDrawsTheWait(true);
  });

  it('reports nothing once the report has been taken back', () => {
    let cleared = 0;

    const stopReporting = onHoldsCleared(() => {
      cleared += 1;
    });

    stopReporting();

    const release = holdScreen();

    release();

    expect(cleared).toBe(0);
  });
});

/*
  The host takes a screen down a tick late, so the next one has started its own wait by then.
*/
describe('a screen taken down after the next one has started', () => {
  beforeEach(() => {
    setHostDrawsTheWait(true);
  });

  it('leaves the report of the next screen in place', () => {
    const stopReportingLeftScreen = onHoldsCleared(() => {});

    setHostDrawsTheWait(true);

    let cleared = 0;

    const release = holdScreen();

    onHoldsCleared(() => {
      cleared += 1;
    });

    stopReportingLeftScreen();
    release();

    expect(cleared).toBe(1);
  });

  /* A screen left before it started asks for its report once the next one is up. */
  it('leaves the report of the next screen in place when both are waiting on it', () => {
    const release = holdScreen();
    let cleared = 0;

    onHoldsCleared(() => {
      cleared += 1;
    });

    const stopReportingLeftScreen = onHoldsCleared(() => {});

    stopReportingLeftScreen();
    release();

    expect(cleared).toBe(1);
  });

  it('leaves the next screen held when it is taken down still reading', () => {
    const { unmount } = renderHook(() => useHoldScreenWhile(true));
    const releaseLeftScreen = holdScreen();

    setHostDrawsTheWait(true);

    let cleared = 0;

    const release = holdScreen();

    onHoldsCleared(() => {
      cleared += 1;
    });

    unmount();
    releaseLeftScreen();

    expect(isScreenHeld()).toBe(true);
    expect(cleared).toBe(0);

    release();

    expect(isScreenHeld()).toBe(false);
    expect(cleared).toBe(1);
  });
});

describe('holding the wait while a screen reads', () => {
  beforeEach(() => {
    setHostDrawsTheWait(true);
  });

  it('holds nothing while the screen has everything it needs', () => {
    renderHook(() => useHoldScreenWhile(false));

    expect(isScreenHeld()).toBe(false);
  });

  it('holds the wait open while the screen is still reading', () => {
    renderHook(() => useHoldScreenWhile(true));

    expect(isScreenHeld()).toBe(true);
  });

  it('releases the hold once the screen has read what it needs', () => {
    const { rerender } = renderHook(({ isWaiting }) => useHoldScreenWhile(isWaiting), {
      initialProps: { isWaiting: true },
    });

    rerender({ isWaiting: false });

    expect(isScreenHeld()).toBe(false);
  });

  it('reports the screen ready once the last read is done', () => {
    let cleared = 0;

    onHoldsCleared(() => {
      cleared += 1;
    });

    const { rerender } = renderHook(({ isWaiting }) => useHoldScreenWhile(isWaiting), {
      initialProps: { isWaiting: true },
    });

    rerender({ isWaiting: false });

    expect(cleared).toBe(1);
  });

  it('reports nothing while another part of the screen is still reading', () => {
    let cleared = 0;

    onHoldsCleared(() => {
      cleared += 1;
    });

    const stillReading = holdScreen();

    const { rerender } = renderHook(({ isWaiting }) => useHoldScreenWhile(isWaiting), {
      initialProps: { isWaiting: true },
    });

    rerender({ isWaiting: false });

    expect(cleared).toBe(0);

    stillReading();

    expect(cleared).toBe(1);
  });
});
