import { act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints, type ApiSbomComponent } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  buildGate,
  control,
  labels,
  mockDependencies,
  nodeRow,
  purlOf,
} from '@tests/sbom-component-tree';

import { sbomKeys } from '@/features/sbom/queries/keys';
import { buildApiSbomComponent, buildApiSbomFile } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

/** Answers one component from then on, and counts the requests for it. */
function answer(record: ApiSbomComponent) {
  const requested = vi.fn();

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.component(record.id)), () => {
      requested();

      return HttpResponse.json(record);
    })
  );

  return requested;
}

/** The same component as the server holds it after it changed. */
const changed = (record: ApiSbomComponent) => {
  const { name, version } = buildApiSbomComponent();

  return { ...record, name, version };
};

const title = () => query('sbom-component-title')?.textContent ?? '';

/** The page of a dependency, open under parent 0 with its tree rooted at its one parent. */
async function openDependency() {
  const parent = buildApiSbomComponent({ dependency_count: 1, is_dependency: false });
  const page = buildComponentPage({ component: { is_dependency: true }, parents: [parent] });

  mockComponentPage(page, { parentsById: new Map([[String(parent.id), []]]) });
  mockDependencies(new Map([[parent.id, [page.component]]]));

  const user = userEvent.setup();
  const opened = { user, ...(await renderAtRoute(page.path)) };

  await nodeRow(parent.id, page.component.id);

  return { ...opened, page, parent };
}

describe('opening a component from the tree', () => {
  it("reads the parent afresh when the parent's label is pressed", async () => {
    const { user, router, page, parent } = await openDependency();
    const fresh = changed(parent);
    const requested = answer(fresh);

    await user.click(control(await nodeRow(parent.id), 'sbom-tree-label'));

    await waitFor(() => expect(title()).toContain(fresh.name));
    await waitFor(() => expect(labels()[0]).toBe(purlOf(fresh)));
    expect(requested).toHaveBeenCalledTimes(1);

    expect(router.state.location.pathname).toBe(
      `${page.scan.path}/components/${parent.id}/0/overview`
    );
  });

  it('reads the component and the tree again when its own label is pressed, and again on Back', async () => {
    const { user, router, page, parent } = await openDependency();
    const [freshParent, fresh] = [changed(parent), changed(page.component)];
    const parentRequested = answer(freshParent);
    const requested = answer(fresh);

    mockDependencies(new Map([[parent.id, [fresh]]]));
    await user.click(control(await nodeRow(parent.id, page.component.id), 'sbom-tree-label'));

    await waitFor(() => expect(title()).toContain(fresh.name));
    await waitFor(() => expect(labels()).toEqual([purlOf(freshParent), purlOf(fresh)]));
    expect(router.state.location.pathname).toBe(`${page.base}/${parent.id}/overview`);
    expect(requested).toHaveBeenCalledTimes(1);
    expect(parentRequested).toHaveBeenCalledTimes(1);

    act(() => router.history.back());

    await waitFor(() => expect(requested).toHaveBeenCalledTimes(2));
  });

  it('reads the component again after an opening that was left part way', async () => {
    const page = buildComponentPage();
    const spies = mockComponentPage(page);
    const { gate, open } = buildGate();

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.file('*')), async () => {
        await gate;

        return HttpResponse.json(page.scan.file);
      })
    );

    /* Nothing of the scan is held here, so the opening waits on the gated scan. */
    const { router } = await renderAtRoute('/dashboard/sbom/component-inventory');

    act(() => router.history.push(page.path));
    await waitFor(() => expect(spies.component).toHaveBeenCalledTimes(1));
    act(() => router.history.back());
    open();
    await waitFor(() => expect(router.state.status).toBe('idle'));

    act(() => router.history.push(page.path));
    await element('sbom-component-page');

    expect(spies.component).toHaveBeenCalledTimes(2);
  });

  it('reads the component again after a refused opening', async () => {
    const page = buildComponentPage();

    mockComponentPage(page);

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.component(page.component.id)),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    const { router } = await renderAtRoute(page.path);
    const requested = answer(page.component);

    act(() => router.history.push(page.scan.path));
    await element('sbom-scan-details-page');
    act(() => router.history.push(page.path));
    await element('sbom-component-page');

    expect(requested).toHaveBeenCalledTimes(1);
  });

  it('shows nothing a preload read once the page is opened', async () => {
    const page = buildComponentPage();

    mockComponentPage(page);

    const { router } = await renderAtRoute(page.scan.path);

    await element('sbom-scan-details-page');
    await act(() => router.preloadRoute({ to: page.path }));

    const fresh = changed(page.component);
    const requested = answer(fresh);

    act(() => router.history.push(page.path));

    await waitFor(() => expect(title()).toContain(fresh.name));
    expect(requested).toHaveBeenCalledTimes(1);
  });

  it('reads the component once from the bare address however slow the other reads are', async () => {
    const page = buildComponentPage();
    const spies = mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.file('*')), async () => {
        await delay(1200);

        return HttpResponse.json(page.scan.file);
      })
    );

    await renderAtRoute(`${page.base}/0`);
    await element('sbom-component-page');

    expect(spies.component).toHaveBeenCalledTimes(1);
  });
});

describe('the records of an open component', () => {
  it('drops the tree and its root when the page is left', async () => {
    const { router, queryClient, page, parent } = await openDependency();

    const held = () =>
      [sbomKeys.component(parent.id), ...sbomKeys.tree(page.scan.file.id)].flatMap((queryKey) =>
        queryClient.getQueryCache().findAll({ queryKey })
      );

    expect(held()).not.toHaveLength(0);
    act(() => router.history.push(page.scan.path + '?view_type=list'));
    await element('sbom-scan-details-page');

    await waitFor(() => expect(held()).toHaveLength(0));
  });

  it("reads the component's own scan rather than the one in the address", async () => {
    const own = buildApiSbomFile({ is_outdated: true });
    const page = buildComponentPage({ component: { sb_file: own.id } });

    mockComponentPage(page);

    const scan = { ...own, sb_project: page.scan.project.id };

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.file(own.id)), () => HttpResponse.json(scan))
    );

    await renderAtRoute(page.path);
    await element('sbom-component-page');

    expect(query('sbom-component-tree')).toBeNull();
  });

  it('removes the tree when the scan is pushed as outdated', async () => {
    const { page } = await openDependency();

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.file(page.scan.file.id)), () =>
        HttpResponse.json({ ...page.scan.file, is_outdated: true })
      )
    );

    act(() => publishWebsocketRecord('sbom-file', { id: page.scan.file.id }));

    await waitFor(() => expect(query('sbom-component-tree')).toBeNull());
  });
});
