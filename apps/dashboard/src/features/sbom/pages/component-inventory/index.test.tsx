import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import {
  INVENTORY,
  inventoryPath,
  openInventory,
  pressFirstComponent,
  searchBox,
} from '@tests/sbom-component-inventory';

import { buildApiSbomInventoryComponent } from '@tests/factories';
import { trailSteps } from '@tests/sbom-component-insights';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

const cells = (row: HTMLElement) => [...row.querySelectorAll('td')];

const chips = (row: HTMLElement) =>
  [...row.querySelectorAll('[data-test-sbom-component-status]')].map((chip) => chip.textContent);

const paginationBar = async () =>
  waitFor(() => {
    const bar = document.querySelector<HTMLElement>('[data-slot="pagination"]');

    if (!bar) {
      throw new Error('No pagination bar is shown');
    }

    return bar;
  });

describe('SBOM component inventory list', () => {
  it('lists the name, type, version and status of each component', async () => {
    const versioned = buildApiSbomInventoryComponent({
      component_type: 'file',
      version: '4.4.3',
      latest_version: '4.4.3',
      status: 'VULNERABLE',
    });

    const model = buildApiSbomInventoryComponent({
      component_name: '',
      component_type: 'machine-learning-model',
      version: '',
      status: 'SECURE',
    });

    await openInventory(inventoryPath('junit'), { inventory: [versioned, model] });
    await waitFor(() => expect(rows()).toHaveLength(2));

    const [first, second] = [...rows()];

    expect(cells(first).map((cell) => cell.textContent)).toEqual([
      versioned.component_name,
      akMT('file'),
      versioned.version,
      akMT('chipStatus.vulnerable'),
    ]);

    /* A model is not checked against a vulnerability feed, so it reads as unknown rather than secure. */
    expect(cells(second).map((cell) => cell.textContent)).toEqual([
      model.bom_ref,
      akMT('sbomModule.mlModel'),
      '-',
      akMT('chipStatus.unknown'),
    ]);

    expect(within(first).getByTitle(versioned.component_name)).toHaveClass('truncate');
    expect(within(first).getByTitle(versioned.version)).toHaveClass('truncate');
  });

  it('marks a component a newer version exists of as outdated beside its status', async () => {
    const component = buildApiSbomInventoryComponent({
      component_type: 'library',
      version: '1.0.0',
      latest_version: '2.0.0',
      status: 'SECURE',
    });

    await openInventory(inventoryPath('lib'), { inventory: [component] });
    await waitFor(() => expect(rows()).toHaveLength(1));

    expect(chips(rows()[0])).toEqual([akMT('chipStatus.secure'), akMT('chipStatus.outdated')]);
  });

  it('wraps the chips of a row, and leaves those of the drawer on one line', async () => {
    const component = buildApiSbomInventoryComponent({
      component_type: 'library',
      version: '1.0.0',
      latest_version: '2.0.0',
      status: 'VULNERABLE',
    });

    const { user } = await openInventory(inventoryPath('lib'), { inventory: [component] });

    const chipLine = (container: HTMLElement) =>
      within(container).getByText(akMT('chipStatus.outdated')).closest('[data-slot=chip]')
        ?.parentElement;

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(chipLine(rows()[0])).toHaveClass('flex-wrap');

    expect(chipLine(await pressFirstComponent(user))?.className).toBe('flex items-center gap-1.75');
  });

  it("gives the name three times the width of the other columns, as irene's widths do", async () => {
    await openInventory(inventoryPath('junit'), { inventory: [buildApiSbomInventoryComponent()] });
    await waitFor(() => expect(rows()).toHaveLength(1));

    const table = await element('sbom-inventory-table');

    expect([...table.querySelectorAll('col')].map((column) => column.style.width)).toEqual([
      '300px',
      '100px',
      '100px',
      '100px',
    ]);
  });

  it('pages through the list, and goes back to the first page when the page size changes', async () => {
    const inventory = Array.from({ length: 12 }, () => buildApiSbomInventoryComponent());

    const { spies, user, router } = await openInventory(
      inventoryPath('junit', { component_limit: '10' }),
      { inventory }
    );

    await waitFor(() => expect(rows()).toHaveLength(10));
    expect(await paginationBar()).toHaveTextContent(akMT('sbomModule.components'));

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        component_limit: 10,
        component_offset: 10,
        component_query: 'junit',
      })
    );

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(rows()[0]).toHaveTextContent(inventory[10].component_name);

    await user.click(within(await paginationBar()).getByRole('combobox'));

    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      '10',
      '25',
      '50',
    ]);

    await user.click(screen.getByRole('option', { name: '25' }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        component_limit: 25,
        component_offset: 0,
      })
    );

    await waitFor(() => expect(rows()).toHaveLength(12));
    expect(spies.inventory.mock.calls.at(-1)?.[0].params.get('offset')).toBe('0');
  });

  it('says when nothing was found, with no pages to turn', async () => {
    await openInventory(inventoryPath('junit'), { inventory: [] });

    expect(
      await screen.findByText(akMT('sbomModule.componentInventory.noResultsTitle'))
    ).toBeVisible();

    expect(
      screen.getByText(akMT('sbomModule.componentInventory.noResultsDescription'))
    ).toBeVisible();

    expect(query('sbom-inventory-empty-svg')).toBeInTheDocument();
    expect(document.querySelector('[data-slot="pagination"]')).toBeNull();
  });
});

describe('SBOM component inventory past its last page', () => {
  it('keeps the pages when the address names an offset past the end', async () => {
    const inventory = Array.from({ length: 12 }, () => buildApiSbomInventoryComponent());

    const { user } = await openInventory(
      inventoryPath('junit', { component_limit: '10', component_offset: '20' }),
      { inventory }
    );

    expect(await paginationBar()).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.componentInventory.noResultsTitle'))).toBeNull();

    await user.click(screen.getByRole('button', { name: akMT('previous') }));
    await waitFor(() => expect(rows()).toHaveLength(10));
  });
});

describe('SBOM component inventory address', () => {
  it('opens the first 50 of every type when the address holds only the search', async () => {
    const { spies, router } = await openInventory(inventoryPath('junit'));

    await waitFor(() => expect(spies.inventory).toHaveBeenCalledTimes(1));

    expect(Object.fromEntries(spies.inventory.mock.calls[0][0].params)).toEqual({
      limit: '50',
      offset: '0',
      q: 'junit',
    });

    expect(router.state.location.search).toEqual({ component_query: 'junit' });
  });

  it('opens the page, page size and type the address names', async () => {
    const { spies } = await openInventory(
      inventoryPath('junit', {
        component_limit: '25',
        component_offset: '25',
        component_type: 'file',
      })
    );

    await waitFor(() => expect(spies.inventory).toHaveBeenCalledTimes(1));

    expect(Object.fromEntries(spies.inventory.mock.calls[0][0].params)).toEqual({
      limit: '25',
      offset: '25',
      q: 'junit',
      component_type: 'file',
    });
  });

  it.each(['1234', 'true'])('searches for %s as text', async (text) => {
    const { spies } = await openInventory(`${INVENTORY}?component_query=${text}`);

    expect(await searchBox()).toHaveValue(text);
    await waitFor(() => expect(spies.inventory).toHaveBeenCalled());
    expect(spies.inventory.mock.calls[0][0].params.get('q')).toBe(text);
  });

  it('replaces the entry, so Back leaves the page', async () => {
    const { user, router } = await openInventory(INVENTORY);
    const entries = router.history.length;

    await user.type(await searchBox(), 'junit');

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ component_query: 'junit' })
    );

    expect(router.history).toHaveLength(entries);
  });

  it('trails SCA > All Components, whose first step leads to the apps', async () => {
    await openInventory();

    expect(trailSteps()).toEqual([
      akMT('sbomModule.scaBreadcrumbTitle'),
      akMT('sbomModule.allComponents'),
    ]);

    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', {
        name: akMT('sbomModule.scaBreadcrumbTitle'),
      })
    ).toHaveAttribute('href', '/dashboard/sbom/apps');

    await waitFor(() =>
      expect(document.title).toContain(
        `${akMT('sbomModule.componentInventory.title')} | ${akMT('SBOM')}`
      )
    );
  });
});
