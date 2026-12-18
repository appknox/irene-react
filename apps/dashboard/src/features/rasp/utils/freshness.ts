/** What a query offers the freshness indicator. `useQuery`'s result is one. */
export interface RaspFreshnessSource {
  dataUpdatedAt: number;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
}

/** What `RaspFreshness` and `RaspSectionHeader` show and do. */
export interface RaspFreshnessState {
  /** When the oldest data on screen arrived, in epoch milliseconds; 0 before any did. */
  updatedAt: number;

  /** Whether any of it is being read again. */
  isRefreshing: boolean;

  /** Reads all of it again. */
  onRefresh: () => void;
}

/**
 * Joins the queries a page shows into one freshness: the page is as fresh as
 * its oldest answer, it is refreshing while any is read, and refreshing reads
 * every one again.
 *
 * @example
 * <RaspSectionHeader freshness={raspFreshnessOf(apps, digest)} … />
 *
 * @param sources - The queries whose data the page shows.
 * @returns The state to hand the header.
 */
export function raspFreshnessOf(...sources: RaspFreshnessSource[]): RaspFreshnessState {
  const arrivals = sources.map((source) => source.dataUpdatedAt).filter((at) => at > 0);

  return {
    updatedAt: arrivals.length > 0 ? Math.min(...arrivals) : 0,
    isRefreshing: sources.some((source) => source.isFetching),
    onRefresh: () => {
      for (const source of sources) {
        void source.refetch();
      }
    },
  };
}
