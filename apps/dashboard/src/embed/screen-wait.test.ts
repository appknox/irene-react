import { beforeEach, describe, expect, it } from 'vitest';

import {
  holdScreen,
  hostDrawsTheWait,
  isScreenHeld,
  markHostPlaceholderDown,
  onHoldsCleared,
  setHostDrawsTheWait,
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
