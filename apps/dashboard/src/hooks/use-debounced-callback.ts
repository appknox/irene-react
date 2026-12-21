import { useEffect, useRef } from 'react';

/**
 * Defers a call until the caller has stopped making it.
 *
 * Every call restarts the wait and only the last one runs, so an action
 * repeated per keystroke reaches its target once.
 *
 * @param run - What to call once the calls stop.
 * @param delayMs - How long they have to stop for.
 * @returns `send`, which defers `run`, and `cancel`, which drops a call still waiting.
 */
export function useDebouncedCallback<TArgs extends unknown[]>(
  run: (...args: TArgs) => void,
  delayMs: number
) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /* Read when the timer fires rather than when it was set, so a stale closure never runs. */
  const latest = useRef(run);

  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  const cancel = () => clearTimeout(timer.current);

  const send = (...args: TArgs) => {
    cancel();
    timer.current = setTimeout(() => latest.current(...args), delayMs);
  };

  return { send, cancel };
}
