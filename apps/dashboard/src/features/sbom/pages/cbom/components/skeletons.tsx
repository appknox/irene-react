import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** Stands in for the rows of the list while they are on their way. */
export function CbomRowsSkeleton() {
  return (
    <div role="status" aria-label={akMT('loading')} data-test-cbom-rows-skeleton>
      {Array.from({ length: 10 }, (_, index) => (
        <div key={index} className="flex h-10 items-center gap-8 border-t border-divider px-4.25">
          <AkSkeleton width="28%" height="1rem" />

          <AkSkeleton width="10%" height="1rem" />

          <AkSkeleton width="12%" height="1rem" />

          <AkSkeleton width="6%" height="1rem" />

          <AkSkeleton width="14%" height="1rem" />
        </div>
      ))}
    </div>
  );
}

/** Stands in for the whole tab until it is known what the scan came to. */
export function CbomSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4 pt-4" data-test-cbom-skeleton>
      <div className="w-full rounded-xs border border-border bg-background px-4.25 py-2.25">
        <AkSkeleton width="35rem" height="1.5rem" className="max-w-full" />
      </div>

      <div className="w-full rounded-xs border border-border bg-background">
        <div className="px-4.25 py-3">
          <AkSkeleton width="45rem" height="2.25rem" className="max-w-full" />
        </div>

        <CbomRowsSkeleton />
      </div>
    </div>
  );
}
