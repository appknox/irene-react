import { Button } from 'react-aria-components/Button';
import { TreeItem, TreeItemContent } from 'react-aria-components/Tree';
import type { ComponentProps, ReactNode, RefObject } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import type { IconName } from '@irene/ui/icons/sets';

import { useSbomTree } from './tree-context';
import { useIsOutOfView } from './use-box-scroll';

/* irene offers the way back only to a parent with this many dependencies on screen. */
const GO_TO_PARENT_MIN_CHILDREN = 9;

/** Scrolls the box, and only the box, to the parent's row, and leaves the focus on it. */
function scrollToRow(box: HTMLElement | null, row: HTMLElement | null) {
  if (!box || !row) {
    return;
  }

  const top = box.scrollTop + row.getBoundingClientRect().top - box.getBoundingClientRect().top;

  box.scrollTo({ top, behavior: 'smooth' });
  row.focus({ preventScroll: true });
}

/** An underlined button with its icon after the words. */
function ActionButton({
  icon,
  children,
  ...props
}: Readonly<ComponentProps<typeof Button> & { icon: IconName; children: ReactNode }>) {
  return (
    <Button
      {...props}
      className="
        inline-flex cursor-pointer items-center gap-1.75 rounded-sm font-medium text-secondary
        underline outline-none
        data-focus-visible:ring-2 data-focus-visible:ring-ring
      "
    >
      {children}
      <AkIcon name={icon} />
    </Button>
  );
}

/** Props for the `SbomTreeChildActions` component. */
interface SbomTreeChildActionsProps {
  parentKey: string;
  parentRowRef: RefObject<HTMLDivElement | null>;
  /** The level of the dependencies the actions sit under. */
  depth: number;
  loadedCount: number;
  canViewMore: boolean;
  onViewMore: () => void;
}

/**
 * The row under a node's last loaded dependency: "View More" while there are
 * more, and "Go to Parent" once the parent has scrolled away.
 *
 * It is a row of the tree rather than part of the load-more item, so that the
 * arrow keys reach its buttons.
 */
export function SbomTreeChildActions({
  parentKey,
  parentRowRef,
  depth,
  loadedCount,
  canViewMore,
  onViewMore,
}: Readonly<SbomTreeChildActionsProps>) {
  const { box } = useSbomTree();

  const canGoToParent = useIsOutOfView(box, parentRowRef, loadedCount >= GO_TO_PARENT_MIN_CHILDREN);

  if (!canViewMore && !canGoToParent) {
    return null;
  }

  return (
    <TreeItem
      id={`actions:${parentKey}`}
      textValue={canViewMore ? akMT('viewMore') : akMT('goToParent')}
      className="
        outline-none
        data-focus-visible:ring-2 data-focus-visible:ring-ring data-focus-visible:ring-inset
      "
    >
      <TreeItemContent>
        {/* The indent follows the level, which no class can express. */}
        <div className="flex h-8.5 items-center gap-3.5" style={{ paddingLeft: 76 + depth * 20 }}>
          {canViewMore && (
            <ActionButton
              icon="material-symbols:arrow-downward"
              onPress={onViewMore}
              data-test-sbom-tree-view-more
            >
              {akMT('viewMore')}
            </ActionButton>
          )}

          {canGoToParent && (
            <ActionButton
              icon="material-symbols:supervisor-account-outline"
              onPress={() => scrollToRow(box, parentRowRef.current)}
              data-test-sbom-tree-go-to-parent
            >
              {akMT('goToParent')}
            </ActionButton>
          )}
        </div>
      </TreeItemContent>
    </TreeItem>
  );
}
