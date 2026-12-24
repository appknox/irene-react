import { faker } from '@faker-js/faker';
import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildComponents,
  buildGate,
  buildParent,
  control,
  labels,
  mockDependencies,
  nodeRow,
  nodeRows,
  purlOf,
} from '@tests/sbom-component-tree';

import {
  buildScan,
  element,
  openScan,
  query,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

/** A tree of one root, its dependencies, and theirs where given. */
async function openTree(childCount = 2) {
  const root = buildParent();
  const children = buildComponents(childCount);
  const scan = buildScan({}, [root]);
  const opened = await openScan(scan);
  const dependencies = mockDependencies(new Map([[root.id, children]]));

  const expand = async () =>
    opened.user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));

  return { ...opened, root, children, dependencies, expand };
}

describe('SbomComponentTree expansion', () => {
  it('loads 15 children when a node is expanded and shows two skeleton rows meanwhile', async () => {
    const root = buildParent();
    const children = buildComponents(15);
    const { gate, open } = buildGate();
    const { user } = await openScan(buildScan({}, [root]));
    const dependencies = mockDependencies(new Map([[root.id, children]]), gate);

    await user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));

    const loading = await element('sbom-tree-children-loading');

    expect(loading.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(2);

    /* irene takes no other expander press until the nodes being read have arrived. */
    expect(control(await nodeRow(root.id), 'sbom-tree-expander')).toHaveAttribute(
      'aria-disabled',
      'true'
    );

    open();

    await waitFor(() => expect(nodeRows()).toHaveLength(16));

    expect(dependencies).toHaveBeenCalledExactlyOnceWith(String(root.id), {
      limit: '15',
      offset: '0',
    });

    expect(labels()).toEqual([root, ...children].map(purlOf));
    expect(query('sbom-tree-children-loading')).toBeNull();
    expect(query('sbom-tree-view-more')).toBeNull();

    const expander = control(await nodeRow(root.id), 'sbom-tree-expander');

    expect(expander).toHaveAttribute('aria-expanded', 'true');
    expect(expander).toHaveAttribute('aria-label', akMT('collapse'));
  });

  it('shows skeleton rows under a node at any depth', async () => {
    const root = buildParent();
    const child = buildParent();
    const { gate, open } = buildGate();
    const { user } = await openScan(buildScan({}, [root]));

    mockDependencies(new Map([[root.id, [child]]]));
    await user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));
    const childRow = await nodeRow(root.id, child.id);

    mockDependencies(new Map([[child.id, buildComponents(1)]]), gate);
    await user.click(control(childRow, 'sbom-tree-expander'));

    expect(await element('sbom-tree-children-loading')).toBeInTheDocument();

    open();
    await waitFor(() => expect(nodeRows()).toHaveLength(3));
  });

  it('keeps the loaded children of a node collapsed and expanded again', async () => {
    const { expand, dependencies } = await openTree();

    await expand();
    await waitFor(() => expect(nodeRows()).toHaveLength(3));
    await expand();
    await waitFor(() => expect(nodeRows()).toHaveLength(1));
    await expand();
    await waitFor(() => expect(nodeRows()).toHaveLength(3));

    expect(dependencies).toHaveBeenCalledTimes(1);
  });

  it('offers view more under the last child when the parent has more dependencies', async () => {
    const childCount = faker.number.int({ min: 16, max: 30 });
    const { user, expand, dependencies, children } = await openTree(childCount);

    await expand();
    await waitFor(() => expect(nodeRows()).toHaveLength(16));

    const more = await element('sbom-tree-view-more');
    const lastRow = nodeRows().at(-1);

    expect(lastRow?.compareDocumentPosition(more)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    await user.click(more);

    await waitFor(() => expect(nodeRows()).toHaveLength(childCount + 1));

    expect(dependencies).toHaveBeenLastCalledWith(expect.any(String), {
      limit: '15',
      offset: '15',
    });

    expect(labels().slice(1)).toEqual(children.map(purlOf));
    expect(query('sbom-tree-view-more')).toBeNull();
  });

  it('says the components could not be loaded when children are refused, and retries', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');
    const { expand, root, children } = await openTree();

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.componentDependencies('*')), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await expand();

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentsLoadFailed'))
    );

    expect(await nodeRow(root.id)).toHaveAttribute('aria-expanded', 'true');
    expect(nodeRows()).toHaveLength(1);

    await expand();
    mockDependencies(new Map([[root.id, children]]));
    await expand();

    await waitFor(() => expect(nodeRows()).toHaveLength(3));
  });

  it('expands the same component separately under each of its parents', async () => {
    const shared = buildParent();
    const [leaf] = buildComponents(1);
    const roots = [buildParent(), buildParent()];
    const { user } = await openScan(buildScan({}, roots));

    mockDependencies(
      new Map([
        [roots[0].id, [shared]],
        [roots[1].id, [shared]],
        [shared.id, [leaf]],
      ])
    );

    for (const root of roots) {
      await user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));
    }

    await user.click(control(await nodeRow(roots[1].id, shared.id), 'sbom-tree-expander'));

    expect(await nodeRow(roots[1].id, shared.id, leaf.id)).toBeVisible();
    expect(await nodeRow(roots[0].id, shared.id)).toHaveAttribute('aria-expanded', 'false');
    expect(query('sbom-tree-node', `${roots[0].id}:${shared.id}:${leaf.id}`)).toBeNull();
  });

  it('carries a level line on while a sibling is drawn below, roots read later included', async () => {
    const roots = [buildParent(), ...buildComponents(23), buildParent(), ...buildComponents(1)];
    const { user } = await openScan(buildScan({}, roots));
    const lastOfPage = roots[24];
    const [child] = buildComponents(1);

    mockDependencies(new Map([[lastOfPage.id, [child]]]));
    await user.click(control(await nodeRow(lastOfPage.id), 'sbom-tree-expander'));

    const guide = async () => control(await nodeRow(lastOfPage.id, child.id), 'sbom-tree-guide');

    expect(await guide()).toHaveAttribute('data-test-sbom-tree-guide', 'false');

    await user.click(await element('sbom-tree-root-view-more'));

    await waitFor(async () =>
      expect(await guide()).toHaveAttribute('data-test-sbom-tree-guide', 'true')
    );
  });
});
