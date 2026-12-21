import type { ApiProjectListRequest } from '@irene/api/services/project';

/** The page sizes the listing offers, the first of which it opens on. */
export const PAGE_SIZES = [12, 24, 48] as const;

/** What `All` is worth in the platform and scan-type filters, neither of which the server is sent. */
export const FILTER_ALL = -1;

/** Everything the listing asks the server for, as the screen holds it. */
export interface ProjectListParams {
  limit: number;
  offset: number;
  query: string;
  sortKey: string;
  platform: number;
  team: string;
  scanType: number;
}

/** The listing as it opens: the newest upload first, nothing filtered. */
export const DEFAULT_PROJECT_LIST_PARAMS: ProjectListParams = {
  limit: PAGE_SIZES[0],
  offset: 0,
  query: '',
  sortKey: '-last_file_created_on',
  platform: FILTER_ALL,
  team: '',
  scanType: FILTER_ALL,
};

/** Whether nothing is filtered or searched, which is the count the summary measures against. */
export const isUnfiltered = (params: ProjectListParams) =>
  params.query === DEFAULT_PROJECT_LIST_PARAMS.query &&
  params.team === DEFAULT_PROJECT_LIST_PARAMS.team &&
  params.platform === DEFAULT_PROJECT_LIST_PARAMS.platform &&
  params.scanType === DEFAULT_PROJECT_LIST_PARAMS.scanType;

/**
 * Whether the listing is showing its opening state: the first page, the
 * default sort, nothing searched and nothing filtered.
 *
 * A project the server has just taken in belongs at the top of that listing
 * and nowhere else, so it is the only state a new upload is folded into.
 */
export const isDefaultListing = (params: ProjectListParams) =>
  isUnfiltered(params) &&
  params.offset === DEFAULT_PROJECT_LIST_PARAMS.offset &&
  params.sortKey === DEFAULT_PROJECT_LIST_PARAMS.sortKey;

/**
 * Whether a filter is set. The search is not one of them: the summary row
 * counts narrowed results, and searching narrows them by name rather than
 * by a filter the reader can clear.
 */
export const hasFilters = (params: ProjectListParams) =>
  params.team !== DEFAULT_PROJECT_LIST_PARAMS.team ||
  params.platform !== DEFAULT_PROJECT_LIST_PARAMS.platform ||
  params.scanType !== DEFAULT_PROJECT_LIST_PARAMS.scanType;

/**
 * Turns the screen's state into the request.
 *
 * A filter left at `All` is left out rather than sent as `-1`, because the
 * server reads any value it is sent as a filter to apply.
 *
 * @param params - The page, the search text, the filters and the sort order.
 * @returns What the list endpoint is asked for.
 */
export function toProjectListRequest(params: ProjectListParams): ApiProjectListRequest {
  return {
    limit: params.limit,
    offset: params.offset,
    q: params.query,
    sorting: params.sortKey,
    ...(params.platform === FILTER_ALL ? {} : { platform: params.platform }),
    ...(params.team ? { team: params.team } : {}),
    ...(params.scanType === FILTER_ALL ? {} : { scan_type: params.scanType }),
  };
}
