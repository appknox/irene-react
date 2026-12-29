/** The page sizes the team and collaborator tables offer, as the host offers them. */
export const ACCESS_PAGE_SIZES = [10, 25, 50];

/** The page sizes the add-team and add-collaborator drawers offer. */
export const ADDABLE_PAGE_SIZES = [10, 20, 30];

/** How long typing has to stop before a drawer's search is sent. */
export const SEARCH_DEBOUNCE_MS = 500;

/**
 * Rewrites one row of a cached page of access records.
 *
 * The team and collaborator tables draw their checkbox from the cached page, so
 * a change has to be written there for the box to move before the list is read
 * again.
 *
 * @param page - The page the cache holds, absent before the first read.
 * @param id - The record to rewrite.
 * @param changes - What to change on that record.
 * @returns The page with that record rewritten, or what was cached when there is none.
 */
export function rewriteAccessRow<P extends { items: Array<{ id: number }> }>(
  page: P | undefined,
  id: number,
  changes: Partial<P['items'][number]>
): P | undefined {
  if (!page) {
    return page;
  }

  const items = page.items.map((item) => (item.id === id ? { ...item, ...changes } : item));

  return { ...page, items };
}
