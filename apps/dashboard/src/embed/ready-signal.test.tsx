import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReadySignal } from './ready-signal';
import { holdScreen, hostDrawsTheWait, setHostDrawsTheWait } from './screen-wait';

/** Runs the frame the signal waits for before it tells the host. */
function paintTheFrame() {
  vi.advanceTimersByTime(16);
}

describe('telling the host the screen has content', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setHostDrawsTheWait(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders what it is given', () => {
    const { getByText } = render(
      <ReadySignal onReady={vi.fn()}>
        <p>The screen</p>
      </ReadySignal>
    );

    expect(getByText('The screen')).toBeInTheDocument();
  });

  it('tells the host once the screen has been painted', () => {
    const onReady = vi.fn();

    render(<ReadySignal onReady={onReady}>{null}</ReadySignal>);

    expect(onReady).not.toHaveBeenCalled();

    paintTheFrame();

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('takes the host placeholder down once it has told the host', () => {
    render(<ReadySignal onReady={vi.fn()}>{null}</ReadySignal>);

    paintTheFrame();

    expect(hostDrawsTheWait()).toBe(false);
  });

  it('waits for a screen that is still reading something of its own', () => {
    const onReady = vi.fn();
    const stillReading = holdScreen();

    render(<ReadySignal onReady={onReady}>{null}</ReadySignal>);

    paintTheFrame();

    expect(onReady).not.toHaveBeenCalled();

    stillReading();
    paintTheFrame();

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('tells the host nothing when the page it drew has started reading', () => {
    const onReady = vi.fn();

    render(<ReadySignal onReady={onReady}>{null}</ReadySignal>);

    holdScreen();
    paintTheFrame();

    expect(onReady).toHaveBeenCalledTimes(0);
    expect(hostDrawsTheWait()).toBe(true);
  });

  it('tells the host nothing once the screen has been taken down', () => {
    const onReady = vi.fn();

    const { unmount } = render(<ReadySignal onReady={onReady}>{null}</ReadySignal>);

    unmount();
    paintTheFrame();

    expect(onReady).not.toHaveBeenCalled();
  });

  it('stops waiting on a screen taken down while it was still reading', () => {
    const onReady = vi.fn();
    const stillReading = holdScreen();

    const { unmount } = render(<ReadySignal onReady={onReady}>{null}</ReadySignal>);

    unmount();
    stillReading();
    paintTheFrame();

    expect(onReady).not.toHaveBeenCalled();
  });
});
