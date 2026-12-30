import { faker } from '@faker-js/faker';
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildScan,
  choose,
  element,
  lastRequest,
  listRows,
  mockScan,
  openScan,
  query,
  rows,
  searchesOf,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { buildApiSbomComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

/** Refuses the component requests whose params are the ones asked about; the rest are still answered. */
const refuseComponents = (isRefused: (params: URLSearchParams) => boolean) =>
  server.use(
    http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), ({ request }) =>
      isRefused(new URL(request.url).searchParams)
        ? new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
        : undefined
    )
  );

describe('SBOM component list', () => {
  it('searches once the typing stops, from the first page', async () => {
    const { user, spies } = await openScan(buildScan(), '?view_type=list&component_offset=25');

    await user.type(await element('sbom-scan-search'), 'abc');

    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ q: 'abc', offset: '0' }));
    expect(searchesOf(spies)).toEqual(['abc']);
  });

  it('filters by component type without offering ML model', async () => {
    const { user, spies, router } = await openScan(buildScan(), '?view_type=list');

    await user.click(await element('sbom-column-filter', 'type'));
    await element('ak-filter-dropdown-panel', 'type');

    const options = [...document.querySelectorAll('[data-test-ak-filter-dropdown-option]')];

    expect(options.map((option) => option.textContent)).toEqual(
      ['all', 'framework', 'library', 'file'].map((key) => akMT(key as 'all'))
    );

    await user.keyboard('{Escape}');
    await choose(user, 'type', String(ENUMS.SBOM_COMPONENT_TYPE.LIBRARY));

    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ component_type: 'library' }));

    await user.click(await element('sbom-column-filter', 'type'));
    await user.click(await element('sbom-column-filter-clear', 'type'));

    await waitFor(() => expect(router.state.location.search).not.toHaveProperty('component_type'));
  });

  it('filters by dependency type: all, direct (false), transitive (true)', async () => {
    const { user, spies, router } = await openScan(buildScan(), '?view_type=list');

    await choose(user, 'dependency-type', 'false');
    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ is_dependency: 'false' }));

    await choose(user, 'dependency-type', 'true');
    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ is_dependency: 'true' }));

    await choose(user, 'dependency-type', '');
    await waitFor(() => expect(router.state.location.search).not.toHaveProperty('is_dependency'));
  });

  it('applies the search, type and dependency filters together, and keeps the rest when the search is emptied', async () => {
    const { user, spies } = await openScan(buildScan(), '?view_type=list');
    const search = faker.string.alpha(6);

    await user.type(await element('sbom-scan-search'), search);
    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ q: search }));

    await choose(user, 'type', String(ENUMS.SBOM_COMPONENT_TYPE.LIBRARY));
    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ component_type: 'library' }));

    await choose(user, 'dependency-type', 'false');

    await waitFor(() =>
      expect(lastRequest(spies)).toMatchObject({
        q: search,
        component_type: 'library',
        is_dependency: 'false',
      })
    );

    await user.clear(await element('sbom-scan-search'));
    await waitFor(() => expect(lastRequest(spies)).not.toHaveProperty('q'));

    expect(lastRequest(spies)).toMatchObject({ component_type: 'library', is_dependency: 'false' });
  });

  it('shows "no components found" under the head when a filter empties the list', async () => {
    await openScan(buildScan({}, []), '?view_type=list&is_dependency=true');

    expect(await element('sbom-component-no-matches-title')).toHaveTextContent(
      akMT('sbomModule.componentListEmptyText.title')
    );

    expect(query('sbom-column-filter', 'dependency-type')).toBeVisible();
  });

  it('names the search that matched nothing', async () => {
    await openScan(buildScan({}, []), '?view_type=list&component_query=zzz');

    expect(await element('sbom-component-no-matches-title')).toHaveTextContent(
      akMT('sbomModule.noComponentsMatch', { query: 'zzz' })
    );
  });

  it('says the scan has no components when nothing is filtered', async () => {
    await openScan(buildScan({}, []), '?view_type=list');

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('sbomModule.componentListEmptyText.title')
    );
  });

  it('pages the list through the address', async () => {
    const components = Array.from({ length: 30 }, () => buildApiSbomComponent());
    const { user, router } = await openScan(buildScan({}, components), '?view_type=list');

    await waitFor(() => expect(rows()).toHaveLength(25));
    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expect(rows()).toHaveLength(5));
    expect(router.state.location.search).toMatchObject({ component_offset: 25 });

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '50' }));

    await waitFor(() => expect(rows()).toHaveLength(30));
  });

  it('opens component details with parent 0 on row click', async () => {
    const component = buildApiSbomComponent({ type: 'library' });
    const scan = buildScan({}, [component]);
    const { user, router } = await openScan(scan, '?view_type=list');

    await user.click(await screen.findByText(component.name));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${scan.path}/components/${component.id}/0/overview`
      )
    );
  });

  it('shows componentsLoadFailed when the component list is refused', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');
    const scan = buildScan();

    mockScan(scan);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await renderAtRoute(`${scan.path}?view_type=list`);

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentsLoadFailed'))
    );

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('errorCouldNotLoadData')
    );

    expect(query('sbom-list-state-empty-description')).toBeNull();
    expect(document.querySelector('[data-slot="pagination"]')).toBeNull();
  });

  it('keeps the pages when a later one is refused, so the reader can go back', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    const components = Array.from({ length: 12 }, () => buildApiSbomComponent());

    const { user } = await openScan(
      buildScan({}, components),
      '?view_type=list&component_limit=10'
    );

    await waitFor(() => expect(listRows()).toHaveLength(10));

    refuseComponents((params) => params.get('offset') === '10');
    await user.click(screen.getByRole('button', { name: akMT('next') }));

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(query('sbom-component-table')).toBeNull();

    await user.click(screen.getByRole('button', { name: akMT('previous') }));
    await waitFor(() => expect(listRows()).toHaveLength(10));
  });

  it('keeps the column filters when a filtered list is refused, so the filter can be taken off', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    const { user } = await openScan(buildScan(), '?view_type=list');

    await waitFor(() => expect(listRows()).toHaveLength(1));

    refuseComponents((params) => params.has('component_type'));
    await choose(user, 'type', String(ENUMS.SBOM_COMPONENT_TYPE.LIBRARY));

    expect(await element('sbom-list-refused')).toHaveTextContent(akMT('errorCouldNotLoadData'));
    expect(query('sbom-component-no-matches-title')).toBeNull();

    await user.click(await element('sbom-column-filter', 'type'));
    await user.click(await element('sbom-column-filter-clear', 'type'));

    await waitFor(() => expect(listRows()).toHaveLength(1));
    expect(query('sbom-list-refused')).toBeNull();
  });
});
