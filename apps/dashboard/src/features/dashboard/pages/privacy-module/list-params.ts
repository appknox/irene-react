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
