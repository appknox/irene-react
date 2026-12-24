import { focusManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  buildComponents,
  buildParent,
  control,
  mockDependencies,
  nodeRow,
  nodeRows,
} from '@tests/sbom-component-tree';

import {
  buildScan,
  element,
  openScan,
  query,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

setUpScanDetailsSession();

afterEach(() => focusManager.setFocused(undefined));

async function openTree() {
  const root = buildParent();
  const scan = buildScan({}, [root]);
  const opened = await openScan(scan);
  const dependencies = mockDependencies(new Map([[root.id, buildComponents(2)]]));

  const press = async () =>
    opened.user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));

  await press();
  await waitFor(() => expect(nodeRows()).toHaveLength(3));

  return { ...opened, scan, root, dependencies, press };
}

/** Pushes the scan as the server does, and waits for the scan to be read again. */
async function pushScan({ scan, spies }: Awaited<ReturnType<typeof openTree>>) {
  const reads = spies.file.mock.calls.length;

  act(() => publishWebsocketRecord('sbom-file', { id: scan.file.id }));
  await waitFor(() => expect(spies.file.mock.calls.length).toBeGreaterThan(reads));
}

describe('SbomComponentTree freshness', () => {
  it('asks for nothing when the scan is pushed or the window is focused again', async () => {
    const tree = await openTree();

    await pushScan(tree);
    act(() => focusManager.setFocused(false));
    act(() => focusManager.setFocused(true));

    expect(tree.dependencies).toHaveBeenCalledTimes(1);
    expect(tree.spies.fileComponents).toHaveBeenCalledTimes(1);
    expect(nodeRows()).toHaveLength(3);
  });

  it('reads a node again when it is next opened after the scan is pushed', async () => {
    const tree = await openTree();

    await pushScan(tree);
    await tree.press();
    await tree.press();

    await waitFor(() => expect(tree.dependencies).toHaveBeenCalledTimes(2));
  });

  it('reads the roots and open nodes again when the tree is next shown after a push', async () => {
    const tree = await openTree();

    await pushScan(tree);
    await tree.user.click(await element('sbom-scan-list-button'));
    await element('sbom-component-list');

    const lists = tree.spies.fileComponents.mock.calls.length;

    await tree.user.click(await element('sbom-scan-tree-button'));

    await waitFor(() => expect(tree.dependencies).toHaveBeenCalledTimes(2));
    expect(tree.spies.fileComponents.mock.calls).toHaveLength(lists + 1);
  });

  it('keeps the open nodes and what they loaded across the list and back', async () => {
    const tree = await openTree();

    await tree.user.click(await element('sbom-scan-list-button'));
    await element('sbom-component-list');
    await tree.user.click(await element('sbom-scan-tree-button'));

    await waitFor(() => expect(nodeRows()).toHaveLength(3));
    expect(tree.dependencies).toHaveBeenCalledTimes(1);
  });

  it('keeps the open nodes and what they loaded across a visit to AI-BOM', async () => {
    const tree = await openTree();

    await tree.user.click(await element('sbom-scan-tab', 'aibom'));
    await element('sbom-scan-ai-bom');
    expect(query('sbom-tree')).toBeNull();

    await tree.user.click(await element('sbom-scan-tab', 'sbom'));

    await waitFor(() => expect(nodeRows()).toHaveLength(3));
    expect(await element('sbom-scan-collapse-all')).toBeEnabled();
    expect(tree.dependencies).toHaveBeenCalledTimes(1);
  });

  it('reads the tree afresh, closed, when the page is left and opened again', async () => {
    const tree = await openTree();
    const reads = tree.spies.fileComponents.mock.calls.length;

    await act(() => tree.router.navigate({ to: '/dashboard/sbom/apps' }));
    await waitFor(() => expect(query('sbom-tree')).toBeNull());
    await act(() => tree.router.navigate({ to: tree.scan.path }));

    await waitFor(() => expect(tree.spies.fileComponents.mock.calls).toHaveLength(reads + 1));
    await waitFor(() => expect(nodeRows()).toHaveLength(1));
    await tree.press();
    await waitFor(() => expect(tree.dependencies).toHaveBeenCalledTimes(2));
  });
});
