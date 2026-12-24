import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { SbomListState } from '@/features/sbom/components/list-state';

/** Stands in for the component details while the component, its scan and its app are read. */
export function SbomComponentPageSkeleton() {
  return (
    <div className="flex w-full flex-col" data-test-sbom-component-skeleton>
      <AkSkeleton width="250px" height="14px" className="mt-3.5 mb-7" />

      <div className="mb-5.25 flex justify-between rounded-xs border border-border px-3.5 py-4.5">
        <AkSkeleton width="150px" height="18px" />
      </div>

      <SbomListState
        isEmpty={false}
        isPending
        emptyTitle=""
        illustration={null}
        loadingIllustrationHeight="200px"
      />
    </div>
  );
}
