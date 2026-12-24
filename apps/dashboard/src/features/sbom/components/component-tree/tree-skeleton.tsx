import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';

/** Stands in for the tree while its first nodes are read, as irene's tree skeleton does. */
export function SbomTreeSkeleton({ isFocused }: Readonly<{ isFocused: boolean }>) {
  const rows = Array.from({ length: isFocused ? 3 : 12 }, (_, index) => index);

  return (
    <div
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-b-xs border border-border',
        isFocused ? 'h-[200px]' : 'h-[500px]'
      )}
      role="status"
      aria-label={akMT('loading')}
      data-test-sbom-tree-skeleton
    >
      <div className="mb-3.5 bg-neutral-100 px-2.5 py-1">
        <AkSkeleton width="500px" height="16px" className="my-1.75 max-w-full" />
      </div>

      {rows.map((row) => (
        <div key={row} className="ml-7 flex h-8.5 items-center" data-test-sbom-tree-skeleton-row>
          <span className="relative -top-4.25 h-8.5 w-5 border-b border-l border-border" />

          <AkSkeleton width="500px" height="22px" className="max-w-full" />
        </div>
      ))}
    </div>
  );
}
