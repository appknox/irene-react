import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildComponentPage,
  mockComponentPage,
  openComponent,
} from '@tests/sbom-component-details';

import { componentPurl } from '@/features/sbom/utils/purl';
import { buildApiSbomComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildGate, labels, mockDependencies, purlOf } from '@tests/sbom-component-tree';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

afterEach(() => akNotify.dismiss());

const parent = () => buildApiSbomComponent({ dependency_count: 1 });

const parentLinks = () =>
  Array.from(document.querySelectorAll('[data-test-sbom-component-parent-link]'));

/** The toasts on screen saying the parent was not found. */
const notFoundToasts = () =>
  Array.from(document.querySelectorAll('[data-sonner-toast]')).filter((toast) =>
    toast.textContent?.includes(akMT('sbomModule.parentComponentNotFound'))
  );

describe('the parent of a component', () => {
  it("replaces a parent that is not one of the component's parents with 0 and shows parentComponentNotFound", async () => {
    const said = vi.spyOn(akNotify, 'error');
    const page = buildComponentPage({ parents: [parent()] });
    const { router } = await openComponent(page, `${page.base}/999999/overview`);

    await waitFor(() => expect(router.state.location.pathname).toBe(page.path));
    expect(router.history).toHaveLength(1);
    await element('sbom-tree');

    expect(said).toHaveBeenCalledExactlyOnceWith(
      akMT('sbomModule.parentComponentNotFound'),
      expect.anything()
    );
  });

  it('accepts a parent the server lists after its first page, and lists the rest', async () => {
    const said = vi.spyOn(akNotify, 'error');
    const parents = Array.from({ length: 12 }, parent);
    const last = parents[parents.length - 1];
    const page = buildComponentPage({ component: { is_dependency: true }, parents });
    const path = `${page.base}/${last.id}/overview`;
    const { router } = await openComponent(page, path);

    await element('sbom-tree');

    expect(router.state.location.pathname).toBe(path);
    expect(labels()[0]).toBe(purlOf(last));
    expect(said).not.toHaveBeenCalled();
    expect(parentLinks()).toHaveLength(parents.length - 1);
  });

  it('says so once under StrictMode', async () => {
    const said = vi.spyOn(akNotify, 'error');
    const page = buildComponentPage({ parents: [parent()] });
    mockComponentPage(page);
    const { router } = await renderAtRoute(`${page.base}/999999/overview`, { strict: true });

    await waitFor(() => expect(router.state.location.pathname).toBe(page.path));
    await element('sbom-tree');
    expect(said).toHaveBeenCalledTimes(1);
  });

  it('treats a refused parents request as not verified, ending at parent 0 without looping', async () => {
    const page = buildComponentPage({ component: { is_dependency: true } });

    const { router, spies } = await openComponent(page, `${page.base}/999999/overview`, {
      parents: null,
    });

    await waitFor(() => expect(router.state.location.pathname).toBe(page.path));
    await element('sbom-tree');

    expect(labels()).toEqual([purlOf(page.component)]);
    expect(notFoundToasts()).toHaveLength(1);
    expect(router.history).toHaveLength(1);
    expect(spies.componentParents).toHaveBeenCalledTimes(2);
  });

  it('says so without moving when the parents are refused at parent 0', async () => {
    const page = buildComponentPage();
    const { router, spies } = await openComponent(page, page.path, { parents: null });

    await element('sbom-tree');

    expect(notFoundToasts()).toHaveLength(1);
    expect(router.state.location.pathname).toBe(page.path);
    expect(spies.componentParents).toHaveBeenCalledTimes(1);
  });

  it('keeps the parent in the address when a rate limit stops it from being checked', async () => {
    const held = parent();
    const page = buildComponentPage({ component: { is_dependency: true } });
    const path = `${page.base}/${held.id}/overview`;

    mockComponentPage(page, { parents: [held] });

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.componentParents('*')), () =>
        HttpResponse.json(null, { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS })
      )
    );

    const { router } = await renderAtRoute(path);

    await element('sbom-tree');

    expect(labels()).toEqual([purlOf(held)]);
    expect(router.state.location.pathname).toBe(path);
    expect(notFoundToasts()).toHaveLength(0);
  });

  it('draws the tree header over the skeleton until the check settles', async () => {
    const page = buildComponentPage();
    const { gate, open } = buildGate();

    mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.componentParents(page.component.id)), async () => {
        await gate;

        return HttpResponse.json({ count: 0, next: null, previous: null, results: [] });
      })
    );

    await renderAtRoute(page.path);

    expect(await element('sbom-tree-skeleton')).toBeInTheDocument();
    expect(query('sbom-component-tree-title')).toHaveTextContent(akMT('dependencyTree'));
    expect(query('sbom-tree')).toBeNull();

    open();
    await element('sbom-tree');
  });

  it.each([
    ['a component that is not a dependency', false, '0', null],
    ['a dependency at parent 0', true, '0', 0],
    ['a dependency under the parent in the address', true, 'second', 1],
  ])('starts the tree of %s from the right component', async (_, isDependency, at, rootIndex) => {
    const parents = [parent(), parent(), parent()];
    const page = buildComponentPage({ component: { is_dependency: isDependency }, parents });
    const parentId = at === 'second' ? parents[1].id : at;
    const root = rootIndex === null ? page.component : parents[rootIndex];

    mockComponentPage(page);
    mockDependencies(new Map());

    await openComponent(page, `${page.base}/${parentId}/overview`);
    await element('sbom-tree');

    expect(labels()[0]).toBe(purlOf(root));

    const others = parents.filter((_, index) => index !== rootIndex);

    expect(parentLinks().map((link) => link.textContent)).toEqual(
      others.map((other) => purlOf(other))
    );
  });

  it('roots a dependency with no parents at itself, with no parents box', async () => {
    const page = buildComponentPage({ component: { is_dependency: true } });

    await openComponent(page);
    await element('sbom-tree');

    expect(labels()).toEqual([purlOf(page.component)]);
    expect(query('sbom-component-multiple-parents')).toBeNull();
  });

  it('lists the other parents as links under multipleParents', async () => {
    const parents = [parent(), parent()];
    const page = buildComponentPage({ component: { is_dependency: true }, parents });
    const { user, router } = await openComponent(page);

    const box = await element('sbom-component-multiple-parents');
    const [link] = parentLinks();
    const other = `${page.scan.path}/components/${parents[1].id}/0/overview`;

    expect(box).toHaveTextContent(akMT('multipleParents'));
    expect(parentLinks()).toHaveLength(1);
    expect(link).toHaveTextContent(componentPurl({ ...parents[1], bomRef: parents[1].bom_ref }));
    expect(link).toHaveAttribute('href', other);

    await user.click(link);

    await waitFor(() => expect(query('sbom-component-title')).toHaveTextContent(parents[1].name));

    expect(router.state.location.pathname).toBe(other);
  });
});
