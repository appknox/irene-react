import type { UseQueryResult } from '@tanstack/react-query';

/** The part of a query result that says whether the record is on its way. */
type RelationResult = Pick<UseQueryResult, 'isPending' | 'isError' | 'fetchStatus'>;

/**
 * Whether the relations a record asked for are still on their way.
 *
 * A query turned off because the record carries no id reports `isPending: true`
 * with `fetchStatus: 'idle'`, and is left out here, so a record with no relation
 * to fetch never holds a skeleton on screen.
 *
 * @param queries - The results of the relation queries, in any order.
 */
export function relationState(queries: readonly RelationResult[]) {
  return {
    isPending: queries.some((query) => query.isPending && query.fetchStatus !== 'idle'),
    isError: queries.some((query) => query.isError),
  };
}
