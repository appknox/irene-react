import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** Props for the `SbomTreeFoot` component. */
interface SbomTreeFootProps {
  isLoadingMore: boolean;
  canViewMore: boolean;
  canGoToTop: boolean;
  onViewMore: () => void;
  onGoToTop: () => void;
}

/**
 * Under the tree: "View More" while there are more roots and "Go to Top" once
 * the box overflows. Skeletons take their place while more roots load.
 */
export function SbomTreeFoot({
  isLoadingMore,
  canViewMore,
  canGoToTop,
  onViewMore,
  onGoToTop,
}: Readonly<SbomTreeFootProps>) {
  if (isLoadingMore) {
    return (
      <div className="my-1.75 ml-10.5 flex flex-col gap-1.75" data-test-sbom-tree-roots-loading>
        <AkSkeleton width="600px" height="16px" />

        <AkSkeleton width="600px" height="16px" />

        <AkSkeleton width="600px" height="16px" />
      </div>
    );
  }

  return (
    <div className="my-3.5 ml-5.25 flex items-center gap-3.5">
      {canViewMore && (
        <AkButton
          variant="text"
          color="neutral"
          className="underline"
          onClick={onViewMore}
          rightIcon={<AkIcon name="material-symbols:arrow-downward" />}
          data-test-sbom-tree-root-view-more
        >
          {akMT('viewMore')}
        </AkButton>
      )}

      {canGoToTop && (
        <AkButton
          variant="text"
          color="neutral"
          className="underline"
          onClick={onGoToTop}
          rightIcon={<AkIcon name="material-symbols:arrow-upward" />}
          data-test-sbom-tree-go-to-top
        >
          {akMT('goToTop')}
        </AkButton>
      )}
    </div>
  );
}
