import { AkDivider } from '@irene/ui/ak-divider';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AppIcon } from '@/features/store-release-readiness/components/app-icon';

/** The count rows the summary placeholder draws: failed, its two breakdowns, passed and untested. */
const SUMMARY_ROWS = [1, 2, 3, 4, 5];

/**
 * Stands in for one scan's card while the list is read, drawn to the card's
 * own frame — header band, app, package row, summary bar and counts — so the
 * grid keeps its shape when the scans land.
 */
export function ReleaseCardSkeleton() {
  return (
    <div
      className="box-border h-full overflow-hidden rounded-xs border border-border bg-background"
      data-test-store-release-readiness-card-skeleton
    >
      <div className="flex w-full items-center justify-between bg-neutral-100 p-4">
        <AkSkeleton width="140px" height="22px" variant="rectangular" />

        <AkSkeleton width="90px" height="16px" />
      </div>

      <div className="box-border flex w-full flex-col items-start px-4 pt-2.75 pb-4">
        <AppIcon loading size="medium" rounded />

        <AkSkeleton width="60%" height="20px" className="mt-3" />

        <div className="mt-1 flex w-full items-center justify-between">
          <AkSkeleton width="45%" height="16px" />

          <AkSkeleton width="120px" height="22px" variant="rectangular" />
        </div>

        <AkDivider color="dark" className="mt-4 mb-2" />

        <AkSkeleton width="80px" height="16px" />

        <AkSkeleton width="100%" height="17px" variant="rectangular" className="mt-2" />

        <div className="mt-3 flex w-full flex-col gap-2.5">
          {SUMMARY_ROWS.map((row) => (
            <div key={row} className="flex w-full items-center justify-between">
              <AkSkeleton width="110px" height="14px" />

              <AkSkeleton width="20px" height="14px" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
