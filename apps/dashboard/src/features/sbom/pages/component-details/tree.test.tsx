import { fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import {
  control,
  labels,
  mockDependencies,
  nodeRow,
  nodeRows,
  purlOf,
} from '@tests/sbom-component-tree';

import { buildApiSbomComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

describe('the tree of a component', () => {
  /*
    "Go to Parent Component" must not sit between the highlighted row and its
    dependencies, and a finished level's line must not run on.
  */
  it("keeps the focused component's dependencies together and ends the lines of finished levels", async () => {
    const root = buildApiSbomComponent({ dependency_count: 2 });
    const sibling = buildApiSbomComponent({ dependency_count: 0 });
    const page = buildComponentPage({ component: { is_dependency: true, dependency_count: 2 } });
    const focused = page.component;
    const first = buildApiSbomComponent({ dependency_count: 0 });
    const last = buildApiSbomComponent({ dependency_count: 1 });
    const leaf = buildApiSbomComponent({ dependency_count: 0 });

    mockComponentPage({ ...page, parents: [root] });

    mockDependencies(
      new Map([
        [root.id, [sibling, focused]],
        [focused.id, [first, last]],
        [last.id, [leaf]],
      ])
    );

    const user = userEvent.setup();

    await renderAtRoute(page.path);
    await element('sbom-tree');

    await user.click(control(await nodeRow(root.id, focused.id), 'sbom-tree-expander'));
    await user.click(control(await nodeRow(root.id, focused.id, last.id), 'sbom-tree-expander'));
    await nodeRow(root.id, focused.id, last.id, leaf.id);

    expect(labels()).toEqual([root, sibling, focused, first, last, leaf].map(purlOf));

    const guides = (row: HTMLElement) =>
      Array.from(row.querySelectorAll('[data-test-sbom-tree-guide]'), (node) =>
        node.getAttribute('data-test-sbom-tree-guide')
      );

    /* Every level above the focused branch has finished, so only its own lines go on. */
    expect(guides(nodeRows()[2])).toEqual(['false']);
    expect(guides(nodeRows()[3])).toEqual(['false', 'false']);
    expect(guides(nodeRows()[4])).toEqual(['false', 'false']);
    expect(guides(nodeRows()[5])).toEqual(['false', 'false', 'false']);
    expect(query('sbom-tree-go-to-parent')).toBeNull();
  });

  it("puts Go to Parent under the focused component's own dependencies", async () => {
    const root = buildApiSbomComponent({ dependency_count: 9 });

    const siblings = Array.from({ length: 8 }, () =>
      buildApiSbomComponent({ dependency_count: 0 })
    );

    const page = buildComponentPage({ component: { is_dependency: true, dependency_count: 1 } });
    const focused = page.component;
    const child = buildApiSbomComponent({ dependency_count: 0 });
    const user = userEvent.setup();

    mockComponentPage({ ...page, parents: [root] });

    mockDependencies(
      new Map([
        [root.id, [...siblings, focused]],
        [focused.id, [child]],
      ])
    );

    await renderAtRoute(page.path);
    await user.click(control(await nodeRow(root.id, focused.id), 'sbom-tree-expander'));

    const childRow = await nodeRow(root.id, focused.id, child.id);
    const box = await element('sbom-tree');

    (await nodeRow(root.id)).getBoundingClientRect = () => new DOMRect(0, -500, 800, 34);
    fireEvent.scroll(box);

    const actions = (await element('sbom-tree-go-to-parent')).closest('[role="row"]');
    const rows = Array.from(document.querySelectorAll('[role="row"]'));

    expect(rows.findIndex((row) => row === actions)).toBe(
      rows.findIndex((row) => row === childRow) + 1
    );
  });
});
