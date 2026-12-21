import { useEffect, useState } from 'react';

/**
 * A value as it stands once it has stopped changing.
 *
 * Every change restarts the wait, so a value still being typed never reaches
 * the caller. This is what keeps a request from being sent per keystroke.
 *
 * @param value - The value to follow.
 * @param delayMs - How long it has to hold still before it is passed on.
 * @returns The last value that held still for that long.
 */
export function useDebouncedValue<TValue>(value: TValue, delayMs: number): TValue {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
