import { faker } from '@faker-js/faker';
import { fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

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

/** jsdom has no layout, so the box is given a size and a place to report. */
function layBox(box: HTMLElement, { scrollHeight = 500, clientHeight = 500, scrollTop = 0 }) {
  const scrollTo = vi.fn();

  Object.defineProperties(box, {
    scrollHeight: { configurable: true, value: scrollHeight },
    clientHeight: { configurable: true, value: clientHeight },
    scrollTop: { configurable: true, value: scrollTop },
    scrollTo: { configurable: true, value: scrollTo },
  });

  box.getBoundingClientRect = () => new DOMRect(0, 100, 800, clientHeight);

  return scrollTo;
}

async function openParent(childCount: number) {
  const root = buildParent();
  const children = buildComponents(childCount);
  const opened = await openScan(buildScan({}, [root]));

  mockDependencies(new Map([[root.id, children]]));
  await opened.user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));
  await waitFor(() => expect(nodeRows()).toHaveLength(childCount + 1));

  return { ...opened, root };
}

describe('SbomComponentTree scrolling', () => {
  it('offers go to top once the box overflows by more than 10px, and scrolls only the box', async () => {
    const { user } = await openScan(buildScan());
    const box = await element('sbom-tree');
    layBox(box, { scrollHeight: 510 });

    fireEvent.scroll(box);
    expect(query('sbom-tree-go-to-top')).toBeNull();

    const scrollTo = layBox(box, { scrollHeight: 511 });
    fireEvent.scroll(box);

    await user.click(await element('sbom-tree-go-to-top'));

    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'smooth' });
  });

  it('scrolls to the parent row when go to parent is pressed', async () => {
    const { user, root } = await openParent(faker.number.int({ min: 9, max: 15 }));
    const box = await element('sbom-tree');
    const scrollTop = faker.number.int({ min: 100, max: 400 });
    const scrollTo = layBox(box, { scrollHeight: 2000, scrollTop });
    const parentRow = await nodeRow(root.id);

    parentRow.getBoundingClientRect = () => new DOMRect(0, 40, 800, 34);
    fireEvent.scroll(box);

    await user.click(await element('sbom-tree-go-to-parent'));

    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
      top: scrollTop + 40 - 100,
      behavior: 'smooth',
    });

    expect(parentRow).toHaveFocus();
  });

  it.each([
    { name: 'the parent row is within 50px of the box', childCount: 9, top: 50 },
    { name: 'the parent has fewer than 9 loaded children', childCount: 8, top: -500 },
  ])('offers no go to parent when $name', async ({ childCount, top }) => {
    const { root } = await openParent(childCount);
    const box = await element('sbom-tree');

    layBox(box, { scrollHeight: 2000 });
    (await nodeRow(root.id)).getBoundingClientRect = () => new DOMRect(0, top, 800, 34);
    fireEvent.scroll(box);

    expect(query('sbom-tree-go-to-parent')).toBeNull();
  });
});
