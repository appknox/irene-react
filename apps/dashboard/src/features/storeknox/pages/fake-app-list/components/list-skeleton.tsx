import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { PageWrapper } from '@/components/page-wrapper';
import { SkTableSkeleton } from '@/features/storeknox/components/sk-list-skeleton';

/** Brand abuse, fake apps and the ignored ones, which every app's list carries. */
const TABS = [0, 1, 2];

/**
 * The shape of one app's fake-app list while the app loads: its breadcrumbs, the app panel with
 * its detection date and menu, the platform chips, the tab row, the strip explaining the tab, and
 * the table with its pagination. Each block is sized and bordered like the one that replaces it.
 */
export function FakeAppListSkeleton() {
  return (
    <PageWrapper
      contentWidth="standard"
      className="flex flex-col gap-6"
      aria-busy
      data-test-sk-fake-app-list-skeleton
    >
      <span className="sr-only">{akMT('loading')}</span>

      <div className="w-full">
        <div className="pb-6">
          <AkSkeleton width="250px" height="16px" />
        </div>

        <div className="flex w-full justify-between gap-2 border border-border bg-background p-6">
          <div className="flex items-center gap-4">
            <AkSkeleton variant="circular" width="50px" height="50px" />

            <div className="flex flex-col gap-1.5">
              <AkSkeleton width="200px" height="24px" />

              <AkSkeleton width="280px" height="16px" />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 self-end">
            <AkSkeleton width="110px" height="26px" />

            <AkSkeleton width="36px" height="36px" />
          </div>
        </div>

        <div className="flex w-full gap-2 border border-t-0 border-border bg-background px-4 py-2">
          <AkSkeleton width="90px" height="30px" className="rounded-full" />

          <AkSkeleton width="90px" height="30px" className="rounded-full" />
        </div>
      </div>

      <div className="flex w-full flex-col">
        <div className="flex w-full items-center">
          {TABS.map((tab) => (
            <div key={tab} className="flex h-10 items-center px-4">
              <AkSkeleton width="7rem" height="16px" />
            </div>
          ))}
        </div>

        <div className="border-x border-border bg-background p-2">
          <AkSkeleton width="60%" height="20px" />
        </div>

        <SkTableSkeleton className="border-t-0" />

        <AkSkeleton height="45px" className="mt-2.5 rounded-xs" />
      </div>
    </PageWrapper>
  );
}
