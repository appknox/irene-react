import {
  DetailsSectionHeader,
  DetailsSectionInfo,
} from '@/features/storeknox/components/details-section';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { PageWrapper } from '@/components/page-wrapper';

const VA_RESULT_ROWS = [0, 1, 2];

/**
 * The page's shape while an app loads: the breadcrumbs, the header with its icon, title and
 * controls, the platform chips, the checks section and the scan-results rows, each sized like
 * the content that replaces it so nothing shifts when it arrives.
 */
export function DetailsSkeleton() {
  return (
    <PageWrapper contentWidth="standard" aria-busy="true" data-test-sk-details-skeleton>
      <span className="sr-only">{akMT('loading')}</span>

      <div className="w-full">
        <div className="pb-5.25">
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

          <div className="flex items-center gap-3 self-end">
            <AkSkeleton width="120px" height="36px" />

            <AkSkeleton width="36px" height="36px" />
          </div>
        </div>

        <div className="flex w-full gap-2 border border-t-0 border-border bg-background px-4 py-2">
          <AkSkeleton width="90px" height="30px" />

          <AkSkeleton width="90px" height="30px" />
        </div>
      </div>

      <div className="mt-5.25 flex w-full flex-col">
        <DetailsSectionHeader color="white" className="h-12.5 justify-between">
          <AkSkeleton variant="rectangular" width="125px" height="17px" />

          <AkSkeleton variant="rectangular" width="150px" height="25px" />
        </DetailsSectionHeader>

        <DetailsSectionInfo className="items-center gap-2">
          <AkSkeleton variant="rectangular" width="120px" height="32px" />

          <AkSkeleton variant="rectangular" width="120px" height="32px" />

          <AkSkeleton variant="rectangular" width="120px" height="32px" />
        </DetailsSectionInfo>
      </div>

      <div className="mt-6 flex w-full flex-col">
        <DetailsSectionHeader className="h-10">
          <AkSkeleton variant="rectangular" width="125px" height="17px" />
        </DetailsSectionHeader>

        <DetailsSectionInfo className="flex-col gap-2">
          {VA_RESULT_ROWS.map((row) => (
            <div key={row} className="flex w-full flex-col gap-2">
              {row > 0 && <AkDivider color="light" />}

              <div className="flex w-full items-center gap-5">
                <AkSkeleton variant="rectangular" width="150px" height="17px" />

                <AkSkeleton variant="rectangular" width="130px" height="17px" />
              </div>
            </div>
          ))}
        </DetailsSectionInfo>
      </div>
    </PageWrapper>
  );
}
