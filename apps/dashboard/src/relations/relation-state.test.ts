import { describe, expect, it } from 'vitest';
import { relationState } from '@/relations/relation-state';

/** A query result as the relation hooks read it. */
const result = (state: {
  isPending: boolean;
  isError?: boolean;
  fetchStatus?: 'fetching' | 'idle';
}) => ({
  isPending: state.isPending,
  isError: state.isError ?? false,
  fetchStatus: state.fetchStatus ?? 'fetching',
});

describe('relationState', () => {
  it('reports pending while a relation is being fetched', () => {
    expect(relationState([result({ isPending: true })]).isPending).toBe(true);
  });

  it('reports nothing pending for a relation the record has no id for', () => {
    expect(relationState([result({ isPending: true, fetchStatus: 'idle' })]).isPending).toBe(false);
  });

  it('reports pending when one of several relations is still being fetched', () => {
    const queries = [result({ isPending: false }), result({ isPending: true })];

    expect(relationState(queries).isPending).toBe(true);
  });

  it('reports an error when any relation failed', () => {
    const queries = [result({ isPending: false }), result({ isPending: false, isError: true })];

    expect(relationState(queries).isError).toBe(true);
  });

  it('reports no error and nothing pending when every relation has arrived', () => {
    expect(relationState([result({ isPending: false })])).toEqual({
      isPending: false,
      isError: false,
    });
  });
});
