import type { Mock } from 'vitest';

/** The toast that counts a rate limit down, which `useRateLimitNotice` keeps under one id. */
const COUNTDOWN_ID = 'irene:api:rate-limit-notice';

const isCountdown = (options: unknown) =>
  typeof options === 'object' && options !== null && 'id' in options && options.id === COUNTDOWN_ID;

/**
 * Sorts what was said during a rate limit into the countdown and the rest.
 *
 * @param notify - The mock standing in for `akNotify.error`.
 * @returns Whether the countdown was shown, and the first argument of every other toast.
 */
export function rateLimitToasts(notify: Pick<Mock, 'mock'>) {
  const calls: unknown[][] = notify.mock.calls;

  return {
    hasCountdown: calls.some(([, options]) => isCountdown(options)),
    others: calls.filter(([, options]) => !isCountdown(options)).map(([message]) => message),
  };
}
