/**
 * Sends a request for every item, and refuses if any one of them was refused.
 *
 * Every item is attempted rather than stopping at the first refusal, so one the
 * server will not take does not hold the rest back. The first reason is thrown,
 * which is what the caller reports.
 *
 * @param items - What to send a request for.
 * @param send - Sends one item's request.
 */
export async function resolveAllApiRequests<T>(
  items: readonly T[],
  send: (item: T) => Promise<unknown>
) {
  const settled = await Promise.allSettled(items.map((item) => send(item)));

  for (const result of settled) {
    if (result.status === 'rejected') {
      throw result.reason;
    }
  }
}
