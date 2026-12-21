import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

describe('useDebouncedValue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('hands back what it was given to start with', () => {
    const { result } = renderHook(() => useDebouncedValue('mfva', 500));

    expect(result.current).toBe('mfva');
  });

  it('holds a new value back until the wait is up', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 500), {
      initialProps: { value: 'a' },
    });

    rerender({ value: 'ab' });

    expect(result.current).toBe('a');

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('ab');
  });

  it('restarts the wait on every change, so nothing half-typed gets through', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 500), {
      initialProps: { value: 'a' },
    });

    rerender({ value: 'ab' });

    act(() => {
      vi.advanceTimersByTime(400);
    });

    rerender({ value: 'abc' });

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(result.current).toBe('a');

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(result.current).toBe('abc');
  });

  it('follows a value of any shape, not just text', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 500), {
      initialProps: { value: 1 },
    });

    rerender({ value: 2 });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe(2);
  });

  it('drops a pending value when it is taken off the screen', () => {
    const { result, rerender, unmount } = renderHook(({ value }) => useDebouncedValue(value, 500), {
      initialProps: { value: 'a' },
    });

    rerender({ value: 'ab' });
    unmount();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('a');
  });
});
