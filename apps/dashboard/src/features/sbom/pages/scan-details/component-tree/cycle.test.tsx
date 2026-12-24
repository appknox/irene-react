import { waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  buildParent,
  control,
  mockDependencies,
  nodeRow,
  nodeRows,
  renderTree,
} from '@tests/sbom-component-tree';

import { setUpScanDetailsSession } from '@tests/sbom-scan-details';
import type { ApiSbomComponent } from '@irene/api/services/sbom';

setUpScanDetailsSession();

/** The keys of the rows drawn, in order. */
const keys = () => nodeRows().map((row) => row.getAttribute('data-test-sbom-tree-node'));

/** The tree of one root, with each component's dependencies. */
async function openRoot(
  root: ReturnType<typeof buildParent>,
  byParent: Parameters<typeof mockDependencies>[0]
) {
  const tree = await renderTree([root]);
  const dependencies = mockDependencies(byParent);

  tree.render();

  const expand = async (...ids: ApiSbomComponent['id'][]) =>
    tree.user.click(control(await nodeRow(...ids), 'sbom-tree-expander'));

  return { dependencies, expand };
}

describe('SbomComponentTree with a dependency cycle', () => {
  it('opens a component that depends on itself one level at a time', async () => {
    const root = buildParent();
    const { dependencies, expand } = await openRoot(root, new Map([[root.id, [root]]]));
    const chain = [`${root.id}`, `${root.id}:${root.id}`, `${root.id}:${root.id}:${root.id}`];

    await expand(root.id);
    await waitFor(() => expect(keys()).toEqual(chain.slice(0, 2)));

    await expand(root.id, root.id);
    await waitFor(() => expect(keys()).toEqual(chain));
    expect(dependencies).toHaveBeenCalledTimes(1);
  });

  it('opens two components that depend on each other one level at a time', async () => {
    const first = buildParent();
    const second = buildParent();

    const { expand } = await openRoot(
      first,
      new Map([
        [first.id, [second]],
        [second.id, [first]],
      ])
    );

    const ids = [first.id, second.id, first.id, second.id];
    const chain = ids.map((_, depth) => ids.slice(0, depth + 1).join(':'));

    await expand(first.id);
    await waitFor(() => expect(keys()).toEqual(chain.slice(0, 2)));

    await expand(first.id, second.id);
    await waitFor(() => expect(keys()).toEqual(chain.slice(0, 3)));

    await expand(first.id, second.id, first.id);
    await waitFor(() => expect(keys()).toEqual(chain));
  });
});
