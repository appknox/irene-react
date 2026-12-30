import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

import {
  appRows,
  inventoryPath,
  openInventory,
  openInventoryDrawer,
  pressFirstComponent,
} from '@tests/sbom-component-inventory';

import { buildApiSbomInventoryComponent, buildApiSbomProject } from '@tests/factories';
import { buildGate } from '@tests/sbom-component-tree';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

type Opened = Awaited<ReturnType<typeof openInventory>>;

const apps = (count: number) => Array.from({ length: count }, () => buildApiSbomProject());

const lastAppsRequest = ({ spies }: Pick<Opened, 'spies'>) =>
  Object.fromEntries(spies.inventoryProjects.mock.calls.at(-1)?.[0].params ?? []);

const history = () =>
  screen.findByRole('checkbox', { name: akMT('sbomModule.componentInventory.showHistory') });

const closeDrawer = async ({ user }: Pick<Opened, 'user'>) => {
  await user.click(
    within(await element('sbom-inventory-drawer')).getByRole('button', { name: akMT('close') })
  );

  await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
};

/** Chooses a page size in the drawer's pagination. */
const chooseSize = async ({ user }: Pick<Opened, 'user'>, size: string) => {
  await user.click(within(await element('sbom-inventory-drawer')).getByRole('combobox'));
  await user.click(await screen.findByRole('option', { name: size }));
};

describe('the apps in the SBOM component inventory drawer', () => {
  it('lists the past scans once the history is asked for, from the first page', async () => {
    const opened = await openInventoryDrawer(buildApiSbomInventoryComponent(), {
      inventoryProjects: apps(12),
    });

    await waitFor(() => expect(appRows()).toHaveLength(10));
    expect(lastAppsRequest(opened)).toEqual({ limit: '10', offset: '0' });

    await opened.user.click(within(opened.drawer).getByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(appRows()).toHaveLength(2));
    expect(lastAppsRequest(opened)).toEqual({ limit: '10', offset: '10' });

    /* The words are the box's label, so pressing them ticks it. */
    await opened.user.click(screen.getByText(akMT('sbomModule.componentInventory.showHistory')));

    await waitFor(() =>
      expect(lastAppsRequest(opened)).toEqual({ limit: '10', offset: '0', history: 'true' })
    );

    expect(await history()).toBeChecked();

    await waitFor(() => expect(appRows()).toHaveLength(10));
    await opened.user.click(await history());
    await waitFor(() => expect(lastAppsRequest(opened)).toEqual({ limit: '10', offset: '0' }));
  });

  it('opens another component without the history, on the first page, with the page size kept', async () => {
    const inventory = [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()];

    const opened = await openInventory(inventoryPath('junit'), {
      inventory,
      inventoryProjects: apps(30),
    });

    await pressFirstComponent(opened.user);
    await waitFor(() => expect(appRows()).toHaveLength(10));
    await chooseSize(opened, '25');
    await waitFor(() => expect(appRows()).toHaveLength(25));

    await opened.user.click(await history());
    await waitFor(() => expect(lastAppsRequest(opened)).toHaveProperty('history'));
    await waitFor(() => expect(appRows()).toHaveLength(25));

    await opened.user.click(
      within(await element('sbom-inventory-drawer')).getByRole('button', { name: akMT('next') })
    );

    await waitFor(() => expect(lastAppsRequest(opened).offset).toBe('25'));
    await closeDrawer(opened);
    await opened.user.click(rows()[1]);

    await waitFor(() => expect(lastAppsRequest(opened)).toEqual({ limit: '25', offset: '0' }));

    expect(opened.spies.inventoryProjects.mock.calls.at(-1)?.[0].url.pathname).toContain(
      String(inventory[1].id)
    );

    expect(await history()).not.toBeChecked();
  });

  it('goes back to the first page when the page size changes', async () => {
    const opened = await openInventoryDrawer(buildApiSbomInventoryComponent(), {
      inventoryProjects: apps(12),
    });

    await waitFor(() => expect(appRows()).toHaveLength(10));
    await opened.user.click(within(opened.drawer).getByRole('button', { name: akMT('next') }));
    await waitFor(() => expect(appRows()).toHaveLength(2));
    await chooseSize(opened, '50');

    await waitFor(() => expect(lastAppsRequest(opened)).toEqual({ limit: '50', offset: '0' }));
  });

  it('reads the apps afresh each time the same component is opened', async () => {
    const component = buildApiSbomInventoryComponent();
    const [before, after] = apps(2);
    const opened = await openInventoryDrawer(component, { inventoryProjects: [before] });

    await waitFor(() => expect(appRows()).toHaveLength(1));
    await closeDrawer(opened);

    const { gate, open } = buildGate();

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.inventoryProjects('*')), async () => {
        await gate;

        return HttpResponse.json({ count: 1, next: null, previous: null, results: [after] });
      })
    );

    const drawer = await pressFirstComponent(opened.user);

    expect(within(drawer).queryByText(before.name)).toBeNull();
    expect(query('sbom-list-state')).toHaveAttribute('aria-busy', 'true');

    open();
    expect(await within(drawer).findByText(after.name)).toBeVisible();
  });

  it("never shows one component's apps under another's name", async () => {
    const [first, second] = [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()];
    const [firstApp, secondApp] = apps(2);
    const { gate, open } = buildGate();
    const opened = await openInventory(inventoryPath('junit'), { inventory: [first, second] });

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.inventoryProjects('ID')).replace('ID', ':id'),
        async ({ params }) => {
          const isFirst = params.id === String(first.id);

          await (isFirst ? undefined : gate);

          return HttpResponse.json({
            count: 1,
            next: null,
            previous: null,
            results: [isFirst ? firstApp : secondApp],
          });
        }
      )
    );

    await pressFirstComponent(opened.user);
    await screen.findByText(firstApp.name);
    await closeDrawer(opened);
    await opened.user.click(rows()[1]);

    const drawer = await element('sbom-inventory-drawer');

    expect(drawer).toHaveTextContent(second.component_name);
    expect(within(drawer).queryByText(firstApp.name)).toBeNull();

    await act(async () => {
      open();
      await gate;
    });

    expect(await within(drawer).findByText(secondApp.name)).toBeVisible();
  });
});
