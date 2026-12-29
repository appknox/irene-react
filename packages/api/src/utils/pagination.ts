/**
 * The wrapper the server puts around a list it pages. Pass it through
 * `transformPaginatedResponse` in `@irene/api/utils/transforms` before the
 * rest of the app reads it.
 */
export interface ApiPageEnvelope<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/**
 * A list as the server answers it, which is the wrapper only where that list is
 * paged. An endpoint that pages nothing answers the rows themselves, with no
 * count and no links, and both are read through `transformPaginatedResponse`.
 */
export type ApiListResponse<T> = ApiPageEnvelope<T> | T[];

/** One page of rows, as the rest of the app reads it. */
export interface ApiPage<T> {
  items: T[];
  count: number;
  hasNext: boolean;
  hasPrevious: boolean;
  nextUrl: string | null;
  previousUrl: string | null;
}
