import { faker } from '@faker-js/faker';
import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SBOM_REACHABILITY_SCAN_STATUS, SbomEndpoints } from '@irene/api/services/sbom';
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
  renderTree,
} from '@tests/sbom-component-tree';

import {
  buildScan,
  element,
  lastRequest,
  mockScan,
  openScan,
  query,
  setUpScanDetailsSession,
  vulnerable,
} from '@tests/sbom-scan-details';

import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

describe('SbomComponentTree', () => {
  it('requests only type=1 in tree view, 25 roots at a time', async () => {
    const { spies } = await openScan(buildScan());

    await element('sbom-tree-label');

    expect(spies.fileComponents).toHaveBeenCalledTimes(1);
    expect(lastRequest(spies)).toEqual({ type: '1', limit: '25', offset: '0' });
  });

  it('labels each root with its PURL and status, under the package name', async () => {
    const components = buildComponents(2, { vulnerabilities_count: 0 });
    const scan = buildScan({}, components);

    await openScan(scan);

    for (const component of components) {
      const row = await nodeRow(component.id);

      expect(control(row, 'sbom-tree-label')).toHaveTextContent(purlOf(component));
      expect(control(row, 'sbom-component-status')).toHaveTextContent(akMT('chipStatus.secure'));
    }

    expect(labels()).toEqual(components.map(purlOf));
    expect(await element('sbom-tree-header')).toHaveTextContent(scan.app.package_name);
  });

  it('shows a reachability verdict only on a scan with a reachability record', async () => {
    const component = vulnerable({ dependency_count: 0 });

    await openScan(
      buildScan({ reachability_status: SBOM_REACHABILITY_SCAN_STATUS.FAILED }, [component])
    );

    expect(control(await nodeRow(component.id), 'sbom-reachability-status')).toBeVisible();
  });

  it('draws no reachability verdict on a scan without a record', async () => {
    const component = vulnerable({ dependency_count: 0 });

    await openScan(buildScan({}, [component]));
    await nodeRow(component.id);

    expect(query('sbom-reachability-status')).toBeNull();
  });

  it('draws an expander only on a component with dependencies', async () => {
    const parent = buildParent();
    const [leaf] = buildComponents(1);

    await openScan(buildScan({}, [parent, leaf]));

    const expander = control(await nodeRow(parent.id), 'sbom-tree-expander');

    expect(expander).toHaveAttribute('aria-expanded', 'false');
    expect(expander).toHaveAttribute('aria-label', akMT('expand'));
    expect((await nodeRow(leaf.id)).querySelector('[data-test-sbom-tree-expander]')).toBeNull();
  });

  it('shows twelve skeleton rows while the roots load', async () => {
    const { gate, open } = buildGate();
    const scan = buildScan();

    mockScan(scan);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), async () => {
        await gate;

        return HttpResponse.json({ count: 0, next: null, previous: null, results: [] });
      })
    );

    await renderAtRoute(scan.path);

    const skeleton = await element('sbom-tree-skeleton');

    expect(skeleton.querySelectorAll('[data-test-sbom-tree-skeleton-row]')).toHaveLength(12);

    open();
    await element('sbom-list-state-empty-title');
  });

  it('shows the empty state when the file has no components', async () => {
    await openScan(buildScan({}, []));

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('sbomModule.componentListEmptyText.title')
    );

    expect(query('sbom-list-state-empty-description')).toHaveTextContent(
      akMT('sbomModule.componentListEmptyText.description')
    );

    expect(query('sbom-tree')).toBeNull();
  });

  it('says the components could not be loaded, and not that there are none, when refused', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');
    const scan = buildScan();

    mockScan(scan);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await renderAtRoute(scan.path);

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentsLoadFailed'))
    );

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('errorCouldNotLoadData')
    );

    expect(query('sbom-list-state-empty-description')).toBeNull();
  });

  it('offers view more at the foot when there are more than 25 roots', async () => {
    const components = buildComponents(faker.number.int({ min: 26, max: 40 }));
    const { user, spies } = await openScan(buildScan({}, components));

    await element('sbom-tree-label');
    expect(nodeRows()).toHaveLength(25);

    await user.click(await element('sbom-tree-root-view-more'));

    await waitFor(() => expect(nodeRows()).toHaveLength(components.length));
    expect(lastRequest(spies)).toEqual({ type: '1', limit: '25', offset: '25' });
    expect(query('sbom-tree-root-view-more')).toBeNull();
  });

  it('offers no view more for 25 roots or fewer', async () => {
    await openScan(buildScan({}, buildComponents(25)));
    await element('sbom-tree-label');

    expect(query('sbom-tree-root-view-more')).toBeNull();
  });

  it('shows three skeletons in place of the foot while more roots load', async () => {
    const components = buildComponents(26);
    const { gate, open } = buildGate();
    const { user } = await openScan(buildScan({}, components));

    await element('sbom-tree-label');

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), async () => {
        await gate;

        return HttpResponse.json({
          count: components.length,
          next: null,
          previous: null,
          results: components.slice(25),
        });
      })
    );

    await user.click(await element('sbom-tree-root-view-more'));

    const loading = await element('sbom-tree-roots-loading');

    expect(loading.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(3);
    expect(query('sbom-tree-root-view-more')).toBeNull();

    open();
    await waitFor(() => expect(nodeRows()).toHaveLength(26));
  });

  it('keeps the loaded roots and offers view more again when the next page is refused', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');
    const { user } = await openScan(buildScan({}, buildComponents(26)));

    await element('sbom-tree-label');

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await user.click(await element('sbom-tree-root-view-more'));

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentsLoadFailed'))
    );

    expect(nodeRows()).toHaveLength(25);
    expect(await element('sbom-tree-root-view-more')).toBeVisible();
  });

  it("keeps the lines of unfinished levels through the View More row, under the node's dependencies", async () => {
    const root = buildParent();
    const parent = buildParent();
    const sibling = buildComponents(1)[0];
    const children = buildComponents(3);

    const { render, user } = await renderTree([root]);

    mockDependencies(
      new Map([
        [root.id, [parent, sibling]],
        [parent.id, children],
      ]),
      undefined,
      2
    );

    render();

    await user.click(control(await nodeRow(root.id), 'sbom-tree-expander'));
    await user.click(control(await nodeRow(root.id, parent.id), 'sbom-tree-expander'));

    const actions = (await element('sbom-tree-view-more')).closest<HTMLElement>('[role="row"]');

    const guides = Array.from(
      actions?.querySelectorAll('[data-test-sbom-tree-guide]') ?? [],
      (node) => node.getAttribute('data-test-sbom-tree-guide')
    );

    /* The root has no sibling; the open node has one, so its level's line goes on. */
    expect(guides).toEqual(['false', 'true']);

    const rows = Array.from(document.querySelectorAll('[role="row"]'));
    const at = rows.findIndex((row) => row === actions);

    expect(rows[at - 1]).toBe(await nodeRow(root.id, parent.id, children[1].id));
    expect(rows[at + 1]).toBe(await nodeRow(root.id, sibling.id));
  });
});
