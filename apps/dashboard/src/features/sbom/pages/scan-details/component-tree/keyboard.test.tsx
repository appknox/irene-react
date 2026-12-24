import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  buildComponents,
  buildParent,
  control,
  mockDependencies,
  nodeRow,
  nodeRows,
  renderTree,
} from '@tests/sbom-component-tree';

import { setUpScanDetailsSession } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

async function openTree(childCount: number) {
  const root = buildParent();
  const [sibling] = buildComponents(1);
  const children = buildComponents(childCount);
  const tree = await renderTree([root, sibling]);

  mockDependencies(new Map([[root.id, children]]));
  tree.render();

  return { ...tree, root, sibling, children };
}

describe('SbomComponentTree keyboard', () => {
  it('moves with up and down, expands with right and collapses with left', async () => {
    const { user, root, sibling, children } = await openTree(2);
    const rootRow = await nodeRow(root.id);

    act(() => rootRow.focus());
    await user.keyboard('{ArrowDown}');
    expect(await nodeRow(sibling.id)).toHaveFocus();

    await user.keyboard('{ArrowUp}{ArrowRight}');
    await waitFor(() => expect(nodeRows()).toHaveLength(4));
    expect(rootRow).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{ArrowDown}');
    expect(await nodeRow(root.id, children[0].id)).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(rootRow).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    await waitFor(() => expect(nodeRows()).toHaveLength(2));
    expect(rootRow).toHaveAttribute('aria-expanded', 'false');
  });

  it('reaches the label with right and opens the component with enter', async () => {
    const { user, navigation, file, sibling } = await openTree(0);
    const row = await nodeRow(sibling.id);

    act(() => row.focus());
    await user.keyboard('{ArrowRight}');
    expect(control(row, 'sbom-tree-label')).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(navigation.open).toHaveBeenCalledExactlyOnceWith({
      page: 'componentDetails',
      tab: 'overview',
      projectId: file.projectId,
      fileId: file.id,
      componentId: String(sibling.id),
      parentId: '0',
    });
  });

  it('reaches view more under the last child from the keyboard', async () => {
    const { user, root, children } = await openTree(16);
    const rootRow = await nodeRow(root.id);

    act(() => rootRow.focus());
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(nodeRows()).toHaveLength(17));

    const lastRow = await nodeRow(root.id, children[14].id);

    act(() => lastRow.focus());
    await user.keyboard('{ArrowDown}{ArrowRight}{Enter}');

    await waitFor(() => expect(nodeRows()).toHaveLength(18));
  });
});
