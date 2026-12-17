import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { PageWrapper } from '@/components/page-wrapper';
import { SkTableSkeleton } from '@/features/storeknox/components/sk-list-skeleton';

const TABS = [0, 1, 2];

/**
 * The shape of one app's fake-app list while the app loads: its breadcrumbs, the app panel, the
 * platform chips, the status tabs and the list beneath them.
 */
export function FakeAppListSkeleton() {
  return (
    <PageWrapper contentWidth="standard" className="flex flex-col" aria-busy>
      <span className="sr-only">{akMT('loading')}</span>

      <AkSkeleton width="250px" height="16px" className="my-3.5" />

      <div className="flex w-full justify-between gap-2 border border-border bg-background p-6">
        <div className="flex items-center gap-4">
          <AkSkeleton variant="circular" width="50px" height="50px" />

          <div className="flex flex-col gap-1.5">
            <AkSkeleton width="200px" height="24px" />

            <AkSkeleton width="280px" height="16px" />
          </div>
        </div>

        <AkSkeleton width="36px" height="36px" className="self-end" />
      </div>

      <div className="flex w-full gap-2 border border-t-0 border-border bg-background px-4 py-2">
        <AkSkeleton width="90px" height="30px" />

        <AkSkeleton width="90px" height="30px" />
      </div>

      <div className="mt-4 flex items-end gap-4">
        {TABS.map((tab) => (
          <AkSkeleton key={tab} width="8rem" height="40px" />
        ))}
      </div>

      <SkTableSkeleton />
    </PageWrapper>
  );
}
