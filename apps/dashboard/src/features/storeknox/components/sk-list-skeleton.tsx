import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';

/**
 * The table a StoreKnox listing shows: its header row and the rows beneath it. Every height matches
 * the real element's, so nothing moves when the page replaces this.
 *
 * @param props.rows - How many rows to draw, five by default.
 * @param props.className - Added to the block's own classes.
 */
export function SkTableSkeleton({
  rows = 5,
  className,
}: Readonly<{ rows?: number; className?: string }>) {
  return (
    <div className={cn('flex flex-col gap-3 border border-border bg-background p-4', className)}>
      <AkSkeleton height="40px" />

      {Array.from({ length: rows }, (_, row) => (
        <AkSkeleton key={row} height="52px" />
      ))}
    </div>
  );
}
