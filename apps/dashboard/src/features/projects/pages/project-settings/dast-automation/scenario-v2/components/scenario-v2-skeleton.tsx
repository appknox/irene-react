import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** As many stand-in steps as a scenario usually holds, so the wait is close to the height it is replaced by. */
const STEP_ROWS = [0, 1, 2, 3];

/**
 * The shape of a second-generation scenario while the screen is still loading.
 *
 * It is the same placeholder the host draws before this screen takes over, so
 * handing over is one layout rather than a spinner swapped for a frame.
 */
export function ScenarioV2Skeleton() {
  return (
    <div className="flex w-full flex-col gap-5 pt-1.75 pb-7" data-test-scenario-v2-skeleton>
      <header
        className="
          flex w-full items-center justify-between rounded-xs border border-border bg-background
          px-5.25 py-3.5
        "
      >
        <div className="flex items-center justify-start gap-10.5">
          <div className="flex flex-col gap-1.75">
            <AkSkeleton width="70px" height="14px" />

            <AkSkeleton width="180px" height="20px" />
          </div>

          <div className="flex flex-col gap-2.5">
            <AkSkeleton width="50px" height="14px" />

            <AkSkeleton width="44px" height="22px" />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <AkSkeleton width="24px" height="24px" />

          <AkSkeleton width="1px" height="20px" />

          <AkSkeleton width="24px" height="24px" />
        </div>
      </header>

      <div className="flex w-full flex-col border border-border bg-background p-5.25 shadow-8">
        <div className="mb-3.5 flex w-full items-center justify-between">
          <div className="flex items-center gap-1.75">
            <AkSkeleton width="140px" height="22px" />

            <AkSkeleton width="24px" height="24px" />
          </div>

          <AkSkeleton width="24px" height="24px" />
        </div>

        <div className="flex w-full flex-col gap-1.75">
          <div
            className="
              grid grid-cols-[24px_60px_200px_260px_260px] items-center gap-x-3 border-b
              border-border py-1.5
            "
          >
            <span />

            <AkSkeleton width="40px" height="14px" />

            <AkSkeleton width="50px" height="14px" />

            <AkSkeleton width="110px" height="14px" />

            <AkSkeleton width="130px" height="14px" />
          </div>

          {STEP_ROWS.map((row) => (
            <div
              key={row}
              className="grid grid-cols-[24px_60px_200px_260px_260px] items-center gap-x-3 py-1.5"
            >
              <AkSkeleton width="14px" height="14px" />

              <AkSkeleton width="32px" height="28px" />

              <AkSkeleton width="180px" height="32px" />

              <AkSkeleton width="250px" height="32px" />

              <AkSkeleton width="250px" height="32px" />
            </div>
          ))}
        </div>

        <div className="mt-5.25 flex items-center gap-2.5">
          <AkSkeleton width="120px" height="36px" />

          <AkSkeleton width="150px" height="36px" />
        </div>
      </div>

      <div
        className="
          flex w-full items-center gap-2.5 border border-border bg-background p-5.25 shadow-8
        "
      >
        <AkSkeleton width="80px" height="36px" />

        <AkSkeleton width="80px" height="36px" />
      </div>
    </div>
  );
}
