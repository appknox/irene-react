import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** Stands in for the whole page until the asset has been read. */
export function CryptoAssetSkeleton() {
  return (
    <div
      role="status"
      aria-label={akMT('loading')}
      className="flex w-full flex-col gap-5"
      data-test-crypto-asset-skeleton
    >
      <div className="rounded-xs border border-border bg-background px-3.5 py-4.5">
        <AkSkeleton width="28rem" height="1.25rem" className="max-w-full" />
      </div>

      <div className="flex gap-7 border-b border-border px-3.5 py-2.5">
        <AkSkeleton width="5rem" height="1.25rem" />

        <AkSkeleton width="12rem" height="1.25rem" />
      </div>

      <div className="rounded-xs border border-border bg-background">
        <div className="h-9 bg-neutral-100" />

        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex gap-4 border-b border-divider px-3.5 py-2.25">
            <AkSkeleton width="7rem" height="1.25rem" />

            <AkSkeleton width="16rem" height="1.25rem" />
          </div>
        ))}
      </div>
    </div>
  );
}
