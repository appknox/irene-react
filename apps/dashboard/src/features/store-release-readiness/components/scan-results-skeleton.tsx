import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AppIcon } from '@/features/store-release-readiness/components/app-icon';

/** The rows the assessment table's placeholder draws. */
const ROWS = [1, 2, 3, 4, 5];

/** The outcomes the details card's placeholder draws: failed, passed and untested. */
const OUTCOMES = [1, 2, 3];

/**
 * Stands in for a scan's page while the scan is read: the file summary, the
 * details card, and the assessment heading over a table of five rows whose
 * policy and status columns sit where the real ones will.
 */
export function ScanResultsSkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-7"
      aria-busy
      aria-label={akMT('loading')}
      data-test-store-release-readiness-scan-results-skeleton
    >
      <div className="box-border w-full rounded-xs border border-border bg-background">
        <div className="flex items-center justify-between p-3.5 shadow-3">
          <div className="flex items-center gap-2.75">
            <AppIcon loading />

            <div className="flex flex-col gap-1">
              <AkSkeleton width="180px" height="16px" />

              <AkSkeleton width="115px" height="16px" />
            </div>
          </div>
        </div>

        <AkDivider color="dark" />

        <div className="flex w-full items-center justify-between px-3.5 py-2.75">
          <div className="flex items-center gap-1.75">
            <AkSkeleton width="115px" height="16px" />

            <AkDivider direction="vertical" className="mx-1.75 h-6.5" />

            <AkSkeleton width="25px" height="16px" />
          </div>

          <AkSkeleton width="100px" height="16px" />
        </div>
      </div>

      <div className="box-border w-full rounded-xs border border-border bg-background p-5">
        <div className="flex w-full items-start justify-between gap-6">
          <div className="flex w-[70%] min-w-0 flex-col">
            <div className="flex items-center gap-2.5">
              <AkSkeleton width="140px" height="20px" />

              <AkSkeleton width="70px" height="14px" />
            </div>

            <AkSkeleton width="100%" height="10px" variant="rectangular" className="mt-3.5" />
          </div>

          <div className="flex flex-col items-end gap-1">
            <AkSkeleton width="56px" height="40px" variant="rectangular" />

            <AkSkeleton width="96px" height="14px" />
          </div>
        </div>

        <AkDivider color="light" className="my-5" />

        <div className="flex w-full divide-x divide-border">
          {OUTCOMES.map((outcome) => (
            <div
              key={outcome}
              className="flex min-w-0 flex-1 flex-col gap-1.5 px-5 first:pl-0 last:pr-0"
            >
              <div className="flex items-center gap-2">
                <AkSkeleton width="8px" height="8px" variant="circular" />

                <AkSkeleton width="64px" height="14px" />
              </div>

              <div className="flex items-end gap-5">
                <AkSkeleton width="32px" height="22px" />

                {outcome === 1 && <AkSkeleton width="180px" height="14px" className="mb-0.75" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex w-full flex-col">
        <div
          className="
            box-border flex w-full items-center justify-between rounded-xs border border-border
            bg-background p-3.5
          "
        >
          <AkSkeleton width="200px" height="18px" />

          <AkSkeleton width="140px" height="32px" variant="rectangular" />
        </div>

        <div className="box-border w-full rounded-xs border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <AkSkeleton width="220px" height="14px" />

            <AkSkeleton width="72px" height="14px" />
          </div>

          {ROWS.map((row) => (
            <div
              key={row}
              className="
                flex items-center justify-between border-b border-border px-4 py-3.5
                last:border-b-0
              "
              data-test-store-release-readiness-scan-results-skeleton-row={row}
            >
              <div className="flex max-w-[70%] flex-col gap-1">
                <AkSkeleton width="160px" height="12px" />

                <AkSkeleton width="260px" height="14px" />
              </div>

              <AkSkeleton width="88px" height="24px" variant="rectangular" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
