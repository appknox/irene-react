import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

import {
  appRows,
  INVENTORY,
  inventoryPath,
  openInventory,
  pressFirstComponent,
  searchBox,
} from '@tests/sbom-component-inventory';

import { buildApiSbomInventoryComponent, buildApiSbomProject } from '@tests/factories';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { element, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

type Opened = Awaited<ReturnType<typeof openInventoryOfOne>>;

const pageOf = (result: unknown) =>
  HttpResponse.json({ count: 1, next: null, previous: null, results: [result] });

/** Opens the inventory, where every search finds one component that one app holds. */
async function openInventoryOfOne(path = INVENTORY) {
  const found = buildApiSbomInventoryComponent();

  const target = buildComponentPage({
    component: { bom_ref: found.bom_ref, version: found.version },
  });

  target.scan.components = [target.component];

  const app = buildApiSbomProject({
    id: target.scan.project.id,
    latest_sb_file: target.scan.file.id,
  });

  const opened = await openInventory(path);

  mockComponentPage(target);

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.inventoryProjects('*')), () => pageOf(app)),
    http.get(buildAPITestURL(SbomEndpoints.inventory()), () => pageOf(found))
  );

  return { ...opened, target };
}

/** Searches for a text, then opens the component found inside its app. */
async function openFromSearch({ user }: Pick<Opened, 'user'>, text: string) {
  const box = await searchBox();

  await user.clear(box);
  await user.type(box, text);
  await pressFirstComponent(user);
  await waitFor(() => expect(appRows()).toHaveLength(1));
  await user.click(appRows()[0]);
  await element('sbom-component-page');
}

const allComponents = () =>
  within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', {
    name: akMT('sbomModule.allComponents'),
  });

const linkedSearch = () => {
  const { pathname, searchParams } = new URL(
    allComponents().getAttribute('href') ?? '',
    window.location.origin
  );

  return { pathname, search: Object.fromEntries(searchParams) };
};

describe('the "All Components" step of a component opened from the SBOM component inventory', () => {
  it('leads back to the search, the type and the page the inventory was left at', async () => {
    const opened = await openInventoryOfOne(
      inventoryPath('okhttp', { component_type: 'library', component_limit: '25' })
    );

    await openFromSearch(opened, 'junit');

    expect(linkedSearch()).toEqual({
      pathname: INVENTORY,
      search: {
        component_limit: '25',
        component_offset: '0',
        component_query: 'junit',
        component_type: 'library',
      },
    });
  });

  it('leads back to a later search rather than the one before it', async () => {
    const opened = await openInventoryOfOne();

    await openFromSearch(opened, 'junit');
    await opened.user.click(allComponents());
    expect(await searchBox()).toHaveValue('junit');

    await openFromSearch(opened, 'okhttp');
    expect(linkedSearch().search).toMatchObject({ component_query: 'okhttp' });

    await opened.user.click(allComponents());
    expect(await searchBox()).toHaveValue('okhttp');
  });

  /* The router reads its address as JSON, so a number keeps its digits only when it is quoted. */
  it.each(['1.10', 'a&b=c #100% ü+'])('leads back to a search for "%s" as typed', async (text) => {
    const opened = await openInventoryOfOne();

    await openFromSearch(opened, text);
    await opened.user.click(allComponents());

    expect(await searchBox()).toHaveValue(text);
  });

  it('leads to the bare inventory when it was left without a search', async () => {
    const opened = await openInventoryOfOne();

    await openFromSearch(opened, 'junit');
    await opened.user.click(allComponents());
    await opened.user.click(await element('sbom-inventory-search-clear'));

    await waitFor(() =>
      expect(opened.router.state.location.search).not.toHaveProperty('component_query')
    );

    await act(() => opened.router.navigate({ to: opened.target.path }));
    await element('sbom-component-page');

    expect(allComponents()).toHaveAttribute('href', INVENTORY);
  });
});
