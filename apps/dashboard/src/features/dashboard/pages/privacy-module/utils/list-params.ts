/** Every platform, which is what the list shows when none is chosen. */
export const ALL_PLATFORMS = -1;

/** The page sizes the list offers. */
export const PAGE_SIZES = [10, 25, 50];

/** How many rows a page holds until the reader says otherwise. */
export const DEFAULT_PAGE_SIZE = 10;

/**
 * What the reader has narrowed the list to, and where in it they are.
 *
 * Whoever hosts the screen keeps these, so they survive a reload and a link to
 * them opens on the same page of the same filtered list.
 */
export interface PrivacyAppListParams {
  limit: number;
  offset: number;
  query: string;
  platform: number;
}

/** The whole list, from its first page. */
export const DEFAULT_PRIVACY_APP_LIST_PARAMS: PrivacyAppListParams = {
  limit: DEFAULT_PAGE_SIZE,
  offset: 0,
  query: '',
  platform: ALL_PLATFORMS,
};

/**
 * Reads what the list is narrowed to out of an address's search.
 *
 * Anything missing or unreadable falls back to its default, so a hand-edited
 * address narrows the list as far as it can be read rather than erroring.
 *
 * @param search - The search the address carries, under the keys both apps use.
 * @returns What the list is narrowed to, and where in it the reader is.
 */
export function readPrivacyAppListParams(search: Record<string, unknown>): PrivacyAppListParams {
  const readNumber = (value: unknown, fallback: number) =>
    Number.isFinite(Number(value)) ? Number(value) : fallback;

  return {
    limit: readNumber(search.app_limit, DEFAULT_PAGE_SIZE),
    offset: readNumber(search.app_offset, 0),
    query: typeof search.app_query === 'string' ? search.app_query : '',
    platform: readNumber(search.app_platform, ALL_PLATFORMS),
  };
}

/**
 * Writes those params as the search an address carries.
 *
 * A param sitting at its default is left out, so clearing a filter takes it out
 * of the address instead of writing the default in, and an unfiltered list has
 * the bare address.
 *
 * @param params - What the list is narrowed to.
 * @returns The search, under the keys both apps use.
 */
export function privacyAppListSearch(params: PrivacyAppListParams) {
  return {
    ...(params.limit === DEFAULT_PAGE_SIZE ? {} : { app_limit: params.limit }),
    ...(params.offset === 0 ? {} : { app_offset: params.offset }),
    ...(params.query === '' ? {} : { app_query: params.query }),
    ...(params.platform === ALL_PLATFORMS ? {} : { app_platform: params.platform }),
  };
}
