import { describe, expect, it, vi } from 'vitest';
import { raspFreshnessOf } from './freshness';

/** A query as the freshness reads it. */
const source = (dataUpdatedAt: number, isFetching = false) => ({
  dataUpdatedAt,
  isFetching,
  refetch: vi.fn(() => Promise.resolve()),
});

describe('raspFreshnessOf', () => {
  it('is as fresh as the oldest answer on screen', () => {
    expect(raspFreshnessOf(source(3000), source(1000), source(2000)).updatedAt).toBe(1000);
  });

  it('leaves out a query that has not answered yet', () => {
    expect(raspFreshnessOf(source(0), source(2000)).updatedAt).toBe(2000);
  });

  it('reads 0 while nothing has answered', () => {
    expect(raspFreshnessOf(source(0), source(0)).updatedAt).toBe(0);
  });

  it('is refreshing while any query is read', () => {
    expect(raspFreshnessOf(source(1), source(1, true)).isRefreshing).toBe(true);
    expect(raspFreshnessOf(source(1), source(1)).isRefreshing).toBe(false);
  });

  it('reads every query again on refresh', () => {
    const sources = [source(1), source(2)];

    raspFreshnessOf(...sources).onRefresh();

    for (const query of sources) {
      expect(query.refetch).toHaveBeenCalledOnce();
    }
  });
});
