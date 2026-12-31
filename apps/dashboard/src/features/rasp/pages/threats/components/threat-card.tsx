import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState } from '@/features/rasp/components/rasp-states';

/** Props for `ThreatCard`. */
interface ThreatCardProps<T> {
  title: string;
  note?: string;
  actions?: ReactNode;
  className?: string;
  query: UseQueryResult<T>;
  loadingLabel: string;
  skeleton: ReactNode;
  children: (data: T) => ReactNode;
}

/**
 * One card of the Overview, which waits and fails on its own: its title is
 * there from the start, and a card that cannot be read leaves the others be.
 *
 * @param props.title - The card's heading.
 * @param props.note - The time it covers, when that is not the range chosen.
 * @param props.actions - Controls beside the heading.
 * @param props.className - Classes that place the card.
 * @param props.query - The read it shows.
 * @param props.loadingLabel - Says what is loading, for a screen reader.
 * @param props.skeleton - What stands in for the content while it is read.
 * @param props.children - Draws the content.
 */
export function ThreatCard<T>({
  title,
  note,
  actions,
  className,
  query,
  loadingLabel,
  skeleton,
  children,
}: Readonly<ThreatCardProps<T>>) {
  return (
    <RaspPanel title={title} note={note} actions={actions} className={className}>
      {query.isPending && (
        <div role="status">
          <span className="sr-only">{loadingLabel}</span>
          {skeleton}
        </div>
      )}

      {query.data === undefined && query.isError && (
        <RaspErrorState error={query.error} onRetry={() => void query.refetch()} />
      )}

      {query.data !== undefined && children(query.data)}
    </RaspPanel>
  );
}
