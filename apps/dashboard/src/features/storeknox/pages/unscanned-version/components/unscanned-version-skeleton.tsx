import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

const TABLE_ROWS = [0, 1, 2, 3, 4];

/**
 * The section's shape while the app loads: its two tabs, the overview bar and the versions
 * table, each sized like the content that replaces it.
 */
export function UnscannedVersionSkeleton() {
  return (
    <div className="flex w-full flex-col" aria-busy="true" data-test-sk-unscanned-version-skeleton>
      <span className="sr-only">{akMT('loading')}</span>

      <div className="flex h-10 w-full items-center gap-8 border-b border-border px-4">
        <AkSkeleton variant="rectangular" width="150px" height="17px" />

        <AkSkeleton variant="rectangular" width="150px" height="17px" />
      </div>

      <div className="my-6 flex items-center justify-between bg-background px-5 py-2.75 shadow-12">
        <AkSkeleton variant="rectangular" width="200px" height="20px" />

        <AkSkeleton variant="circular" width="24px" height="24px" />
      </div>

      <div className="flex w-full flex-col border border-border bg-background">
        {TABLE_ROWS.map((row) => (
          <div
            key={row}
            className="
              flex h-12 w-full items-center justify-between gap-4 px-4
              not-last:border-b not-last:border-border
            "
          >
            <AkSkeleton variant="rectangular" width="100px" height="17px" />

            <AkSkeleton variant="rectangular" width="180px" height="17px" />

            <AkSkeleton variant="rectangular" width="120px" height="17px" />

            <AkSkeleton variant="rectangular" width="90px" height="30px" />
          </div>
        ))}
      </div>
    </div>
  );
}
