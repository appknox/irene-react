import { useEffect, useRef, type ReactNode } from 'react';
import type { Key } from 'react-aria-components/Tree';

import { akMT } from '@irene/translations/intl';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import type { SbomFile } from '@irene/api/services/sbom';

import { SbomListState } from '@/features/sbom/components/list-state';

import { SbomTreeSkeleton } from './tree-skeleton';
import { SbomTreeView } from './tree-view';
import { focusRootId, useComponentTree, type SbomTreeFocus } from './use-component-tree';

/** Opens the focused tree's root once it is read; a root the user closes then stays closed. */
function useOpenFocusedRoot(rootKey: string | null, onExpandedChange: (keys: Set<Key>) => void) {
  const openedKey = useRef<string | null>(null);

  useEffect(() => {
    if (rootKey !== null && openedKey.current !== rootKey) {
      openedKey.current = rootKey;
      onExpandedChange(new Set([rootKey]));
    }
  }, [rootKey, onExpandedChange]);
}

/** The key of the row of the focused component: the root itself, or one of its dependencies. */
function highlightedKeyOf(focus: SbomTreeFocus) {
  const rootId = focusRootId(focus);

  return rootId === focus.componentId ? rootId : `${rootId}:${focus.componentId}`;
}

/** Props for the `SbomComponentTree` component. */
interface SbomComponentTreeProps {
  file: SbomFile;
  packageName: string;
  expandedKeys: Set<Key>;
  onExpandedChange: (keys: Set<Key>) => void;
  /** Narrows the tree to one component's branch, on its details page. */
  focus?: SbomTreeFocus;
  /** Drawn at the end of the box, for a component with several parents. */
  multipleParents?: ReactNode;
}

/**
 * The dependency tree of a scan, read a page at a time: the roots, then each
 * node's dependencies as it is opened. A label opens the component's details.
 *
 * @param props.file - The completed scan.
 * @param props.packageName - Names the tree.
 * @param props.expandedKeys - The open nodes, held by the caller.
 * @param props.onExpandedChange - Called with the open nodes after a change.
 * @param props.focus - The component to narrow to.
 * @param props.multipleParents - Drawn under the tree.
 */
export function SbomComponentTree({
  file,
  packageName,
  expandedKeys,
  onExpandedChange,
  focus,
  multipleParents,
}: Readonly<SbomComponentTreeProps>) {
  const roots = useComponentTree(file.id, focus);

  useOpenFocusedRoot((focus && roots.components[0]?.id) || null, onExpandedChange);

  if (roots.isPending) {
    return <SbomTreeSkeleton isFocused={focus !== undefined} />;
  }

  if (roots.components.length === 0) {
    return (
      <SbomListState
        isEmpty
        isPending={false}
        isRefused={roots.isRefused}
        height={focus ? '200px' : '500px'}
        illustration={<NoResult aria-hidden />}
        emptyTitle={akMT('sbomModule.componentListEmptyText.title')}
        emptyDescription={akMT('sbomModule.componentListEmptyText.description')}
        emptyDescriptionClassName="w-[600px] max-w-full text-center"
      />
    );
  }

  return (
    <SbomTreeView
      file={file}
      packageName={packageName}
      roots={roots}
      expandedKeys={expandedKeys}
      onExpandedChange={onExpandedChange}
      highlightedKey={focus ? highlightedKeyOf(focus) : null}
      multipleParents={multipleParents}
    />
  );
}
