import { AkSkeleton } from '@irene/ui/ak-skeleton';

/**
 * Stands in for the scan window while the preference is read.
 *
 * Shaped as the window narrowed to specific hours, which is the widest of the
 * two states, so the loaded fields do not move the rows beside them.
 */
export function ScanWindowSkeleton() {
  return (
    <div className="flex w-full items-start gap-7" data-test-dast-automation-scan-window-skeleton>
      <div className="flex flex-col gap-1.75">
        <AkSkeleton width="100px" height="14px" />

        <AkSkeleton width="180px" height="35px" />
      </div>

      <div className="flex flex-col gap-1.75">
        <AkSkeleton width="55px" height="14px" />

        <AkSkeleton width="190px" height="35px" />
      </div>

      <div className="flex flex-col gap-1.75">
        <AkSkeleton width="70px" height="14px" />

        <AkSkeleton width="190px" height="35px" />
      </div>

      <div className="flex flex-col gap-1.75">
        <AkSkeleton width="75px" height="14px" />

        <AkSkeleton width="320px" height="35px" />
      </div>
    </div>
  );
}
