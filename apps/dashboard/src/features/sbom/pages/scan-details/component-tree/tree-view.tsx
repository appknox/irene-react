import { useIsFetching } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Tree, type Key } from 'react-aria-components/Tree';

import { akMT } from '@irene/translations/intl';
import type { SbomComponent, SbomFile } from '@irene/api/services/sbom';

import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { sbomKeys } from '@/features/sbom/queries/keys';
import { hasReachabilityScan } from '@/relations/sbom';

import { SbomTreeBox } from './tree-box';
import { SbomTreeContext, type SbomTreeShared } from './tree-context';
import { SbomTreeFoot } from './tree-foot';
import { SbomTreeNode } from './tree-node';
import { useBoxScroll } from './use-box-scroll';
import type { useComponentTree } from './use-component-tree';

/* A press on a row does nothing: only its label opens and only its expander opens the node. */
const IGNORE_ROW_PRESS = () => undefined;

/** What the rows share: the box, the open nodes, and how a component is opened. */
function useTreeShared(
  file: SbomFile,
  box: HTMLElement | null,
  expandedKeys: Set<Key>,
  highlightedKey: string | null
): SbomTreeShared {
  const navigation = useSbomNavigation();
  const isLoadingChildren = useIsFetching({ queryKey: sbomKeys.treeChildrenAll() }) > 0;

  const onOpen = (component: SbomComponent, parentId: string) =>
    navigation.open({
      page: 'componentDetails',
      tab: 'overview',
      projectId: file.projectId,
      fileId: file.id,
      componentId: component.id,
      parentId,
    });

  return {
    box,
    expandedKeys,
    isLoadingChildren,
    showReachability: hasReachabilityScan(file),
    highlightedKey,
    onOpen,
  };
}

/** Props for the `SbomTreeView` component. */
interface SbomTreeViewProps {
  file: SbomFile;
  packageName: string;
  roots: ReturnType<typeof useComponentTree>;
  expandedKeys: Set<Key>;
  onExpandedChange: (keys: Set<Key>) => void;
  highlightedKey: string | null;
  multipleParents?: ReactNode;
}

/** The roots that have been read, in their scroll box, with the controls under them. */
export function SbomTreeView({
  file,
  packageName,
  roots,
  expandedKeys,
  onExpandedChange,
  highlightedKey,
  multipleParents,
}: Readonly<SbomTreeViewProps>) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const scroll = useBoxScroll(box);
  const shared = useTreeShared(file, box, expandedKeys, highlightedKey);

  return (
    <SbomTreeContext value={shared}>
      <SbomTreeBox
        ref={setBox}
        packageName={packageName}
        canScrollUp={scroll.canScrollUp}
        canScrollDown={scroll.canScrollDown}
      >
        <Tree
          aria-label={akMT('dependencyTree')}
          expandedKeys={expandedKeys}
          onExpandedChange={onExpandedChange}
          onAction={IGNORE_ROW_PRESS}
          className="outline-none"
        >
          {roots.components.map((component, index) => (
            <SbomTreeNode
              key={component.id}
              component={component}
              parentId="0"
              guides={[]}
              hasNextSibling={index < roots.components.length - 1}
              position={index}
            />
          ))}
        </Tree>

        <SbomTreeFoot
          isLoadingMore={roots.isLoadingMore}
          canViewMore={roots.hasMore}
          canGoToTop={scroll.overflows}
          onViewMore={roots.loadMore}
          onGoToTop={() => box?.scrollTo({ top: 0, behavior: 'smooth' })}
        />

        {multipleParents && <div data-test-sbom-tree-multiple-parents>{multipleParents}</div>}
      </SbomTreeBox>
    </SbomTreeContext>
  );
}
