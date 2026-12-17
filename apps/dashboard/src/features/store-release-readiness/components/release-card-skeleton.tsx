import { AkDivider } from '@irene/ui/ak-divider';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';
import { AppIcon } from '@/features/store-release-readiness/components/app-icon';

/** The failed row and the blockers and warnings under it. */
const FAILED_ROWS = [1, 2, 3];

/** The passed and untested rows. */
const OUTCOME_ROWS = [1, 2];

/**
 * One count row's placeholder: a label and its count.
 *
 * @param props.indented - Whether it sits under the failed row.
 */
function SkeletonRow({ indented = false }: Readonly<{ indented?: boolean }>) {
  return (
    <div className={cn('flex w-full items-center justify-between', indented && 'pl-4')}>
      <AkSkeleton width="100px" height="14px" />

      <AkSkeleton width="20px" height="14px" />
    </div>
  );
}

/**
 * Stands in for one scan's card while the list is read, drawn to the card's
 * own frame — verdict and status, app, summary bar, the two headline counts and
 * the breakdown — so the grid keeps its shape when the scans land.
 */
export function ReleaseCardSkeleton() {
  return (
    <div
      className="
        box-border flex h-full flex-col overflow-hidden rounded-xs border border-border
        bg-background
      "
      data-test-store-release-readiness-card-skeleton
    >
      <div className="flex w-full items-center justify-between bg-neutral-100 p-4">
        <AkSkeleton width="140px" height="22px" variant="rectangular" />

        <AkSkeleton width="80px" height="16px" />
      </div>

      <div className="flex w-full flex-1 flex-col px-4 pt-4 pb-5">
        <div className="flex w-full items-center gap-3">
          <AppIcon loading size="large" rounded className="size-13 rounded-sm" />

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <AkSkeleton width="50%" height="18px" />

            <AkSkeleton width="70%" height="14px" />
          </div>

          <AkSkeleton width="34px" height="34px" variant="rectangular" />

          <AkSkeleton width="34px" height="34px" variant="rectangular" />
        </div>

        <AkDivider color="light" className="my-4" />

        <div className="flex w-full items-center justify-between">
          <AkSkeleton width="100px" height="18px" />

          <AkSkeleton width="60px" height="14px" />
        </div>

        <AkSkeleton width="100%" height="10px" variant="rectangular" className="mt-3" />

        <div className="mt-4 flex w-full flex-col gap-2.5">
          {FAILED_ROWS.map((row) => (
            <SkeletonRow key={row} indented={row > 1} />
          ))}
        </div>

        <AkDivider color="light" className="my-3.5" />

        <div className="flex w-full flex-col gap-2.5">
          {OUTCOME_ROWS.map((row) => (
            <SkeletonRow key={row} />
          ))}
        </div>
      </div>
    </div>
  );
}
