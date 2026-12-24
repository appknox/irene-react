import { Fragment } from 'react';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { SbomListState } from '@/features/sbom/components/list-state';

/** Stands in for the scan details while the scan, its counts and its app are read. */
export function SbomScanPageSkeleton() {
  return (
    <div className="flex w-full flex-col" data-test-sbom-scan-details-skeleton>
      <AkSkeleton width="250px" height="14px" className="mt-3.5 mb-7" />

      <div className="mb-5.25 rounded-xs border border-border bg-background">
        <div className="flex items-center justify-between gap-2.75 px-3.5 py-2.75">
          <div className="flex items-center">
            <AkSkeleton width="40px" height="40px" />

            <AkSkeleton width="250px" height="18px" className="ml-3.5" />
          </div>

          <div className="flex items-center gap-2.75">
            <AkSkeleton width="160px" height="35px" />

            <AkSkeleton width="18px" height="18px" className="ml-5.25" />
          </div>
        </div>
      </div>

      {/* irene draws the spinner alone, with no illustration above it. */}
      <SbomListState
        isEmpty={false}
        isPending
        emptyTitle=""
        illustration={null}
        loadingIllustration={<Fragment />}
      />
    </div>
  );
}
