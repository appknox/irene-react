import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { buildApiSbomInventoryComponent } from '@tests/factories';
import { inventoryPath, openInventory, searchBox } from '@tests/sbom-component-inventory';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

type Opened = Awaited<ReturnType<typeof openInventory>>;

const trigger = () => element('sbom-inventory-type-filter');

const isIconColoured = async () =>
  (await trigger()).querySelector('svg, [data-slot="icon"]')?.classList.contains('text-primary');

const lastSearch = ({ spies }: Opened) =>
  Object.fromEntries(spies.inventory.mock.calls.at(-1)?.[0].params ?? []);

/** Opens the choices, and answers the group that holds them. */
async function openChoices({ user }: Opened) {
  await user.click(await trigger());

  return screen.findByRole('radiogroup', { name: akMT('sbomModule.componentType') });
}

const choices = (group: HTMLElement) =>
  within(group)
    .getAllByRole('radio')
    .map((radio) => radio.closest('label')?.textContent);

const chosen = (group: HTMLElement) =>
  within(group)
    .getAllByRole('radio')
    .filter((radio) => radio.getAttribute('aria-checked') === 'true')
    .map((radio) => radio.closest('label')?.textContent);

describe('SBOM component inventory type filter', () => {
  it('offers every type, with "All" chosen and nothing to clear while none is applied', async () => {
    const opened = await openInventory();

    expect(await trigger()).toHaveTextContent(akMT('sbomModule.componentType'));
    expect(await isIconColoured()).toBe(false);

    const group = await openChoices(opened);

    expect(choices(group)).toEqual([
      akMT('all'),
      akMT('framework'),
      akMT('library'),
      akMT('file'),
      akMT('sbomModule.mlModel'),
    ]);

    expect(chosen(group)).toEqual([akMT('all')]);
    expect(query('sbom-inventory-type-filter-clear')).toBeNull();
  });

  it('sends the name of the type chosen, from the first page, and closes', async () => {
    const opened = await openInventory(inventoryPath('junit', { component_offset: '50' }), {
      inventory: [buildApiSbomInventoryComponent()],
    });

    await openChoices(opened);
    await opened.user.click(screen.getByText(akMT('library')));

    await waitFor(() =>
      expect(opened.router.state.location.search).toEqual({
        component_limit: 50,
        component_offset: 0,
        component_query: 'junit',
        component_type: 'library',
      })
    );

    await waitFor(() =>
      expect(lastSearch(opened)).toMatchObject({ component_type: 'library', offset: '0' })
    );

    await waitFor(() => expect(screen.queryByRole('radiogroup')).toBeNull());
    expect(await trigger()).toHaveTextContent(akMT('library'));
    expect(await isIconColoured()).toBe(true);
  });

  it.each([
    ['framework', () => akMT('framework')],
    ['file', () => akMT('file')],
    ['machine-learning-model', () => akMT('sbomModule.mlModel')],
  ])('reads %s off the address on the trigger and in the choices', async (type, label) => {
    const opened = await openInventory(inventoryPath('junit', { component_type: type }));

    expect(await trigger()).toHaveTextContent(label());
    expect(await isIconColoured()).toBe(true);
    expect(chosen(await openChoices(opened))).toEqual([label()]);
  });

  it('can be cleared when a search finds nothing', async () => {
    const opened = await openInventory(inventoryPath('junit', { component_type: 'library' }));

    expect(
      await screen.findByText(akMT('sbomModule.componentInventory.noResultsTitle'))
    ).toBeVisible();

    await openChoices(opened);
    await opened.user.click(await element('sbom-inventory-type-filter-clear'));

    await waitFor(() => expect(lastSearch(opened)).not.toHaveProperty('component_type'));
    expect(opened.router.state.location.search).not.toHaveProperty('component_type');
    await waitFor(() => expect(screen.queryByRole('radiogroup')).toBeNull());
    expect(await trigger()).toHaveTextContent(akMT('sbomModule.componentType'));
  });

  it('is kept for later when it is chosen before three characters are typed', async () => {
    const opened = await openInventory();

    await openChoices(opened);
    await opened.user.click(screen.getByText(akMT('file')));

    await waitFor(() =>
      expect(opened.router.state.location.search).toMatchObject({ component_type: 'file' })
    );

    expect(opened.spies.inventory).not.toHaveBeenCalled();

    await opened.user.type(await searchBox(), 'junit');

    await waitFor(() =>
      expect(lastSearch(opened)).toMatchObject({ q: 'junit', component_type: 'file' })
    );
  });

  it('carries the text in the box, without waiting for the typing to settle', async () => {
    const component = buildApiSbomInventoryComponent();
    const opened = await openInventory(inventoryPath('junit'), { inventory: [component] });

    await waitFor(() => expect(rows()).toHaveLength(1));
    await openChoices(opened);
    fireEvent.change(await searchBox(), { target: { value: component.component_name } });
    fireEvent.click(screen.getByRole('radio', { name: akMT('framework') }));

    await waitFor(() =>
      expect(opened.router.state.location.search).toMatchObject({
        component_query: component.component_name,
        component_type: 'framework',
      })
    );

    await waitFor(() => expect(rows()).toHaveLength(1));

    /* The one search before and the one after: the two changes made a single request. */
    expect(opened.spies.inventory).toHaveBeenCalledTimes(2);
  });

  it('sends a type it does not know as it is, coloured and clearable but naming none', async () => {
    const opened = await openInventory(inventoryPath('junit', { component_type: 'firmware' }));

    await waitFor(() => expect(lastSearch(opened)).toMatchObject({ component_type: 'firmware' }));

    expect(await trigger()).toHaveTextContent(akMT('sbomModule.componentType'));
    expect(await isIconColoured()).toBe(true);
    expect(chosen(await openChoices(opened))).toEqual([]);
    expect(query('sbom-inventory-type-filter-clear')).toBeInTheDocument();
  });

  it('is opened, chosen from and left by keyboard', async () => {
    const opened = await openInventory(inventoryPath('junit'));

    (await trigger()).focus();
    await opened.user.keyboard('{Enter}');

    const group = await screen.findByRole('radiogroup');

    await waitFor(() =>
      expect(within(group).getByRole('radio', { name: akMT('all') })).toHaveFocus()
    );

    /* Held until the choice is made, as a finger holds it: focus moves a moment after the press. */
    await opened.user.keyboard('{ArrowDown>}');

    await waitFor(() =>
      expect(opened.router.state.location.search).toMatchObject({ component_type: 'framework' })
    );

    await opened.user.keyboard('{/ArrowDown}');
    await waitFor(() => expect(screen.queryByRole('radiogroup')).toBeNull());
    expect(await trigger()).toHaveFocus();
  });
});
