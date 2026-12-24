import { waitFor } from '@testing-library/react';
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

import {
  buildScan,
  element,
  openScan,
  query,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

setUpScanDetailsSession();

async function openThreeLevels() {
  const root = buildParent();
  const child = buildParent();
  const [grandchild] = buildComponents(1);
  const scan = buildScan({}, [root]);
  const opened = await openScan(scan);

  mockDependencies(
    new Map([
      [root.id, [child]],
      [child.id, [grandchild]],
    ])
  );

  await opened.user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));
  await opened.user.click(control(await nodeRow(root.id, child.id), 'sbom-tree-expander'));
  await waitFor(() => expect(nodeRows()).toHaveLength(3));

  return { ...opened, scan, root };
}

describe('SbomComponentTree navigation', () => {
  it("opens component details with the immediate parent's id on label click", async () => {
    const root = buildParent();
    const child = buildParent();
    const [grandchild] = buildComponents(1);
    const { user, render, navigation, file } = await renderTree([root]);

    mockDependencies(
      new Map([
        [root.id, [child]],
        [child.id, [grandchild]],
      ])
    );

    render();

    await user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));
    await user.click(control(await nodeRow(root.id, child.id), 'sbom-tree-expander'));
    await user.click(control(await nodeRow(root.id, child.id, grandchild.id), 'sbom-tree-label'));

    expect(navigation.open).toHaveBeenCalledExactlyOnceWith({
      page: 'componentDetails',
      tab: 'overview',
      projectId: file.projectId,
      fileId: file.id,
      componentId: String(grandchild.id),
      parentId: String(child.id),
    });
  });

  it('opens a root with a parent id of 0', async () => {
    const { user, router, scan, root } = await openThreeLevels();

    await user.click(control(await nodeRow(root.id), 'sbom-tree-label'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${scan.path}/components/${root.id}/0/overview`)
    );
  });

  it('neither opens nor expands when the row itself is pressed', async () => {
    const { user, router, scan, root } = await openThreeLevels();

    await user.click(await nodeRow(root.id));

    expect(await nodeRow(root.id)).toHaveAttribute('aria-expanded', 'true');
    expect(router.state.location.pathname).toBe(scan.path);
  });

  it('collapses every node at once, and loads the first page again on expanding', async () => {
    const { user, root } = await openThreeLevels();
    const collapseAll = await element('sbom-scan-collapse-all');

    expect(collapseAll).toBeEnabled();
    await user.click(collapseAll);

    await waitFor(() => expect(nodeRows()).toHaveLength(1));
    expect(await nodeRow(root.id)).toHaveAttribute('aria-expanded', 'false');
    expect(collapseAll).toBeDisabled();

    const dependencies = mockDependencies(new Map([[root.id, buildComponents(2)]]));

    await user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));

    await waitFor(() => expect(nodeRows()).toHaveLength(3));
    expect(dependencies).toHaveBeenCalledTimes(1);
  });

  it('keeps the expanded nodes across a switch to the list and back', async () => {
    const { user } = await openThreeLevels();

    await user.click(await element('sbom-scan-list-button'));
    await element('sbom-component-list');
    expect(query('sbom-scan-collapse-all')).toBeNull();

    await user.click(await element('sbom-scan-tree-button'));

    await waitFor(() => expect(nodeRows()).toHaveLength(3));
    expect(await element('sbom-scan-collapse-all')).toBeEnabled();
  });
});
