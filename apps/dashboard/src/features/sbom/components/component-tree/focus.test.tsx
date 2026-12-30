import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints, type ApiSbomComponent } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildComponents,
  buildGate,
  buildParent,
  control,
  mockDependencies,
  nodeRow,
  nodeRows,
  purlOf,
  renderTree,
} from '@tests/sbom-component-tree';

import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

type Focus = { componentId: string; parentId: string };

async function renderFocused(component: ApiSbomComponent, focus: Focus) {
  const multipleParents = component.author;
  const props = { focus, multipleParents, packageName: component.name };
  const tree = await renderTree([], props, { component });

  return { ...tree, multipleParents };
}

describe('SbomComponentTree focused on a component', () => {
  it('marks the focused component with the return icon and its tooltip', async () => {
    const parent = buildParent();
    const children = buildComponents(3);
    const focused = children[1];

    const { render, user, multipleParents } = await renderFocused(parent, {
      componentId: String(focused.id),
      parentId: String(parent.id),
    });

    mockDependencies(new Map([[parent.id, children]]));
    render();

    await waitFor(() => expect(nodeRows()).toHaveLength(4));
    expect(await nodeRow(parent.id)).toHaveAttribute('aria-expanded', 'true');

    const row = await nodeRow(parent.id, focused.id);
    const icon = control(row, 'sbom-tree-return');

    expect(document.querySelectorAll('[data-test-sbom-tree-return]')).toHaveLength(1);
    expect(control(row, 'sbom-tree-label')).toHaveAttribute('data-highlighted', 'true');
    expect(icon).toHaveAttribute('aria-label', akMT('highlightedNodeTooltip'));

    await user.hover(icon);

    expect(await element('sbom-tree-return-tooltip')).toHaveTextContent(
      akMT('highlightedNodeTooltip')
    );

    expect(await element('sbom-tree-multiple-parents')).toHaveTextContent(multipleParents);
  });

  it('marks nothing when the component is past the first 15 dependencies', async () => {
    const parent = buildParent();
    const children = buildComponents(16);

    const { render, user } = await renderFocused(parent, {
      componentId: String(children[15].id),
      parentId: String(parent.id),
    });

    mockDependencies(new Map([[parent.id, children]]));
    render();

    await user.click(await element('sbom-tree-view-more'));

    await waitFor(() => expect(nodeRows()).toHaveLength(17));
    expect(query('sbom-tree-return')).toBeNull();
  });

  it('roots the tree at the component itself when it has no parent', async () => {
    const component = buildParent();
    const children = buildComponents(2);

    const { render } = await renderFocused(component, {
      componentId: String(component.id),
      parentId: '0',
    });

    mockDependencies(new Map([[component.id, children]]));
    render();

    await waitFor(() => expect(nodeRows()).toHaveLength(3));

    const row = await nodeRow(component.id);

    expect(control(row, 'sbom-tree-label')).toHaveTextContent(purlOf(component));
    expect(control(row, 'sbom-tree-return')).toBeInTheDocument();
    expect(query('sbom-tree-root-view-more')).toBeNull();
  });

  it('stays collapsed once the user collapses the root', async () => {
    const component = buildParent();

    const { render, user } = await renderFocused(component, {
      componentId: String(component.id),
      parentId: '0',
    });

    mockDependencies(new Map([[component.id, buildComponents(1)]]));
    render();
    await waitFor(() => expect(nodeRows()).toHaveLength(2));

    await user.click(control(await nodeRow(component.id), 'sbom-tree-expander'));

    await waitFor(() => expect(nodeRows()).toHaveLength(1));
  });

  it('uses a 200px box and three skeleton rows while loading', async () => {
    const component = buildParent();
    const { gate, open } = buildGate();

    const { render } = await renderFocused(component, {
      componentId: String(component.id),
      parentId: '0',
    });

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component('*')), async () => {
        await gate;

        return HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN });
      })
    );

    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');

    render();

    const skeleton = await element('sbom-tree-skeleton');

    expect(skeleton).toHaveClass('h-[200px]');
    expect(skeleton.querySelectorAll('[data-test-sbom-tree-skeleton-row]')).toHaveLength(3);

    open();

    expect(await element('sbom-list-state')).toHaveStyle({ height: '200px' });

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('errorCouldNotLoadData')
    );

    expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentsLoadFailed'));
  });
});
