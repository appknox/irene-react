import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { CRYPTO_ASSET_COLUMNS } from '@/features/sbom/pages/cbom/columns';

/**
 * Stands in for the rows of the list while they are on their way.
 *
 * It takes the widths of the columns themselves, so nothing moves sideways when they arrive.
 */
export function CbomRowsSkeleton() {
  return (
    <div
      role="status"
      aria-label={akMT('loading')}
      className="overflow-hidden"
      data-test-cbom-rows-skeleton
    >
      <div className="h-9 min-w-280 border-y border-border bg-neutral-100" />

      {Array.from({ length: 10 }, (_, index) => (
        <div
          key={index}
          className="flex h-10 min-w-280 items-center border-b border-divider last:border-b-0"
        >
          {CRYPTO_ASSET_COLUMNS.map(({ id, meta }) => (
            <div key={id} className="px-4.25" style={{ width: meta?.width }}>
              <AkSkeleton width="70%" height="1rem" />
            </div>
          ))}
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
