import type { ReactNode } from 'react';

import type { SbomFile } from '@irene/api/services/sbom';

import { SbomComponentTree } from '@/features/sbom/components/component-tree';
import { focusRootId } from '@/features/sbom/components/component-tree/use-component-tree';
import { useTreeExpansion } from '@/features/sbom/components/component-tree/use-tree-expansion';
import { useDropOnLeave } from '@/features/sbom/hooks/use-drop-on-leave';
import { sbomKeys } from '@/features/sbom/queries/keys';

/** Props for the `SbomFocusedTree` component. */
interface SbomFocusedTreeProps {
  file: SbomFile;
  packageName: string;
  componentId: string;
  /** The parent the tree starts from; `'0'` to start from the component. */
  rootParentId: string;
  multipleParents?: ReactNode;
}

/**
 * The dependency tree narrowed to one component. What it read is dropped when
 * it goes, so the next opening reads the tree afresh.
 *
 * @param props.file - The component's scan.
 * @param props.packageName - Names the tree.
 * @param props.componentId - The component to mark.
 * @param props.rootParentId - Where the tree starts.
 * @param props.multipleParents - Drawn under the tree.
 */
export function SbomFocusedTree({
  file,
  packageName,
  componentId,
  rootParentId,
  multipleParents,
}: Readonly<SbomFocusedTreeProps>) {
  const focus = { componentId, parentId: rootParentId };
  const expansion = useTreeExpansion(file.id);

  useDropOnLeave(sbomKeys.component(focusRootId(focus)));

  return (
    <SbomComponentTree
      file={file}
      packageName={packageName}
      expandedKeys={expansion.expandedKeys}
      onExpandedChange={expansion.setExpandedKeys}
      focus={focus}
      multipleParents={multipleParents}
    />
  );
}
