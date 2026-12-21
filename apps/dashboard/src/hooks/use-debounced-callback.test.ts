import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

describe('useDebouncedCallback', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('waits before calling what it was given', () => {
    const run = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(run, 500));

    act(() => result.current.send('mfva'));

    expect(run).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(run).toHaveBeenCalledExactlyOnceWith('mfva');
  });

  it('runs only the last of a run of calls', () => {
    const run = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(run, 500));

    act(() => {
      result.current.send('a');
      result.current.send('ab');
      result.current.send('abc');
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(run).toHaveBeenCalledExactlyOnceWith('abc');
  });

  it('restarts the wait on every call', () => {
    const run = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(run, 500));

    act(() => result.current.send('a'));

    act(() => {
      vi.advanceTimersByTime(400);
    });

    act(() => result.current.send('ab'));

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(run).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(run).toHaveBeenCalledExactlyOnceWith('ab');
  });

  it('drops a waiting call when it is cancelled', () => {
    const run = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(run, 500));

    act(() => result.current.send('a'));
    act(() => result.current.cancel());

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(run).not.toHaveBeenCalled();
  });

  it('calls the newest function it was given, not the one the call was made with', () => {
    const first = vi.fn();
    const second = vi.fn();

    const { result, rerender } = renderHook(({ run }) => useDebouncedCallback(run, 500), {
      initialProps: { run: first },
    });

    act(() => result.current.send('a'));
    rerender({ run: second });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledExactlyOnceWith('a');
  });

  it('drops a waiting call when it is taken off the screen', () => {
    const run = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(run, 500));

    act(() => result.current.send('a'));
    unmount();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(run).not.toHaveBeenCalled();
  });

  it('passes every argument through', () => {
    const run = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(run, 500));

    act(() => result.current.send('a', 2, true));

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(run).toHaveBeenCalledExactlyOnceWith('a', 2, true);
  });
});
