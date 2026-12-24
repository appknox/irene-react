import { useRef } from 'react';
import { TreeItem, TreeItemContent, TreeLoadMoreItem } from 'react-aria-components/Tree';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SBOM_TREE_CHILD_PAGE_SIZE } from '@/features/sbom/queries/sbom';
import { componentPurl } from '@/features/sbom/utils/purl';

import { SbomTreeChildActions } from './child-actions';
import { SbomTreeNodeContent } from './node-content';
import { useSbomTree } from './tree-context';
import { useNodeChildren } from './use-node-children';

/** The two rows that stand in for a node's dependencies while they are read. */
function ChildrenLoading({ depth }: Readonly<{ depth: number }>) {
  return (
    <TreeLoadMoreItem isLoading>
      {/* The indent follows the level, which no class can express. */}
      <div
        className="flex flex-col gap-1.75 py-1.75"
        style={{ paddingLeft: 76 + (depth - 1) * 20 }}
        data-test-sbom-tree-children-loading
      >
        <AkSkeleton width="600px" height="16px" />

        <AkSkeleton width="600px" height="16px" />
      </div>
    </TreeLoadMoreItem>
  );
}

/** Props for the `SbomTreeNode` component. */
interface SbomTreeNodeProps {
  component: SbomComponent;
  /** The chain of ids above this node; absent at a root. */
  parentKey?: string;
  /** The immediate parent, `'0'` at a root. */
  parentId: string;
  /** Whether each level above has a sibling still to come. */
  guides: boolean[];
  /** Whether a sibling is drawn after this node. */
  hasNextSibling: boolean;
  /** The node's place among its siblings. */
  position: number;
}

/**
 * A component and, once opened, its dependencies.
 *
 * The same component can sit under several parents, so a node is keyed by the
 * whole chain of ids down to it, while its dependencies are read by its own id.
 */
export function SbomTreeNode({
  component,
  parentKey,
  parentId,
  guides,
  hasNextSibling,
  position,
}: Readonly<SbomTreeNodeProps>) {
  const { expandedKeys, highlightedKey } = useSbomTree();
  const rowRef = useRef<HTMLDivElement>(null);

  const key = parentKey ? `${parentKey}:${component.id}` : component.id;
  const purl = componentPurl(component);
  const hasDependencies = component.dependencyCount > 0;
  const isExpanded = hasDependencies && expandedKeys.has(key);
  /* irene marks the focused component only within its parent's first page. */
  const isHighlighted = highlightedKey === key && position < SBOM_TREE_CHILD_PAGE_SIZE;

  const dependencies = useNodeChildren(component.id, isExpanded);
  const childGuides = [...guides, hasNextSibling];
  /*
    A closed node draws no dependencies, whatever the cache holds: React Aria
    builds a closed item's children too, so a dependency cycle would never end.
  */
  const shown = isExpanded ? dependencies.items : [];

  return (
    <TreeItem
      ref={rowRef}
      id={key}
      textValue={purl}
      hasChildItems={hasDependencies}
      className="
        outline-none
        data-focus-visible:ring-2 data-focus-visible:ring-ring data-focus-visible:ring-inset
      "
      data-test-sbom-tree-node={key}
    >
      <TreeItemContent>
        <SbomTreeNodeContent
          component={component}
          purl={purl}
          parentId={parentId}
          guides={guides}
          isExpanded={isExpanded}
          isHighlighted={isHighlighted}
        />
      </TreeItemContent>

      {shown.map((dependency, index) => (
        <SbomTreeNode
          key={dependency.id}
          component={dependency}
          parentKey={key}
          parentId={component.id}
          guides={childGuides}
          hasNextSibling={index < shown.length - 1}
          position={index}
        />
      ))}

      {isExpanded && dependencies.isLoading && <ChildrenLoading depth={childGuides.length} />}

      {isExpanded && (
        <SbomTreeChildActions
          parentKey={key}
          parentRowRef={rowRef}
          depth={childGuides.length}
          loadedCount={shown.length}
          canViewMore={dependencies.hasMore && !dependencies.isLoading}
          onViewMore={dependencies.loadMore}
        />
      )}
    </TreeItem>
  );
}
