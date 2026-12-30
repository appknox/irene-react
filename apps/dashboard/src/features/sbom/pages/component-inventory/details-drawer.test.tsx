import { faker } from '@faker-js/faker';
import { fireEvent, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  appRows,
  inventoryPath,
  openInventory,
  openInventoryDrawer,
  pressFirstComponent,
} from '@tests/sbom-component-inventory';

import { buildApiSbomInventoryComponent, buildApiSbomProject } from '@tests/factories';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const cellsOf = (row: HTMLElement) =>
  [...row.querySelectorAll('td')].map((cell) => cell.textContent);

const apps = (count: number) => Array.from({ length: count }, () => buildApiSbomProject());

/** Gives what closes an animation to wait for, which jsdom, having no stylesheet of the app, does not. */
function animateClosing() {
  const computed = window.getComputedStyle.bind(window);

  vi.spyOn(window, 'getComputedStyle').mockImplementation((target, pseudo) =>
    Object.defineProperty(computed(target, pseudo), 'animationName', {
      configurable: true,
      get: () => (target.getAttribute('data-state') === 'closed' ? 'slide-out' : 'none'),
    })
  );
}

describe('SBOM component inventory drawer', () => {
  it('describes the component and lists the apps that hold it', async () => {
    const component = buildApiSbomInventoryComponent({
      component_type: 'library',
      version: '1.0.0',
      latest_version: '2.0.0',
      status: 'VULNERABLE',
    });

    const app = buildApiSbomProject({ dependency_type: 'transitive' });

    const { drawer } = await openInventoryDrawer(component, { inventoryProjects: [app] });

    expect(drawer).toHaveClass('w-175');

    expect(
      within(drawer).getByText(akMT('sbomModule.componentInventory.detailsTitle'))
    ).toBeVisible();

    expect(query('sbom-inventory-drawer-name')).toHaveTextContent(component.component_name);
    expect(query('sbom-inventory-drawer-type')).toHaveTextContent(akMT('library'));
    expect(query('sbom-inventory-drawer-version')).toHaveTextContent(component.version);

    expect(query('sbom-inventory-drawer-latest-version')).toHaveTextContent(
      component.latest_version
    );

    expect(within(drawer).getByText(akMT('chipStatus.vulnerable'))).toBeVisible();
    expect(within(drawer).getByText(akMT('chipStatus.outdated'))).toBeVisible();

    expect(within(drawer).getByText(akMT('sbomModule.componentInventory.appsTitle'))).toBeVisible();

    await waitFor(() => expect(appRows()).toHaveLength(1));

    expect(cellsOf(appRows()[0])).toEqual([
      app.name,
      app.package_name,
      'Transitive',
      formatDateTime(app.last_sca_analysis_on, 'dayMonthYear'),
    ]);

    expect(within(appRows()[0]).getByTitle(app.name)).toHaveClass('truncate');
    expect(within(appRows()[0]).getByTitle(app.package_name)).toHaveClass('truncate');
    expect(appRows()[0].lastElementChild).toHaveClass('text-center');
  });

  it('leaves the versions out for a component without any, and keeps its status', async () => {
    const component = buildApiSbomInventoryComponent({
      component_type: 'file',
      version: '',
      latest_version: '',
      status: 'SECURE',
    });

    const { drawer } = await openInventoryDrawer(component);

    expect(query('sbom-inventory-drawer-version')).toBeNull();
    expect(query('sbom-inventory-drawer-latest-version')).toBeNull();
    expect(within(drawer).queryByText(akMT('sbomModule.componentVersion'))).toBeNull();
    expect(within(drawer).queryByText(akMT('sbomModule.latestVersion'))).toBeNull();
    expect(within(drawer).getByText(akMT('chipStatus.secure'))).toBeVisible();
  });

  it("dates an app by its vulnerability scan first, and dashes what it doesn't have", async () => {
    const scannedAt = faker.date.past().toISOString();

    const inventoryProjects = [
      buildApiSbomProject({ vulnerability_scan_completed_at: scannedAt }),
      buildApiSbomProject({ last_sca_analysis_on: null, dependency_type: null }),
    ];

    await openInventoryDrawer(buildApiSbomInventoryComponent(), { inventoryProjects });
    await waitFor(() => expect(appRows()).toHaveLength(2));

    expect(cellsOf(appRows()[0]).at(-1)).toBe(formatDateTime(scannedAt, 'dayMonthYear'));
    expect(cellsOf(appRows()[1]).slice(2)).toEqual(['-', '-']);
  });

  it('says when no app holds the component', async () => {
    const { drawer } = await openInventoryDrawer(buildApiSbomInventoryComponent());

    expect(
      await within(drawer).findByText(akMT('sbomModule.componentInventory.noAppsFound'))
    ).toBeVisible();

    expect(document.querySelector('[data-test-sbom-inventory-apps-table]')).toBeNull();
  });

  it('shows why the apps could not be read', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');
    const component = buildApiSbomInventoryComponent();
    const detail = faker.lorem.sentence();

    const opened = await openInventory(inventoryPath(component.component_name), {
      inventory: [component],
    });

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.inventoryProjects('*')), () =>
        HttpResponse.json({ detail }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await pressFirstComponent(opened.user);
    await waitFor(() => expect(notify).toHaveBeenCalledWith(detail));
    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('opens from the keyboard, and gives focus back to the row when it closes', async () => {
    const { user } = await openInventory(inventoryPath('junit'), {
      inventory: [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()],
    });

    await waitFor(() => expect(rows()).toHaveLength(2));
    rows()[1].focus();
    await user.keyboard('{Enter}');
    await element('sbom-inventory-drawer');
    await user.keyboard('{Escape}');

    await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
    expect(rows()[1]).toHaveFocus();
  });

  it('keeps the component drawn while the drawer slides away', async () => {
    animateClosing();

    const component = buildApiSbomInventoryComponent();
    const { user } = await openInventoryDrawer(component, { inventoryProjects: apps(1) });

    await waitFor(() => expect(appRows()).toHaveLength(1));
    await user.keyboard('{Escape}');

    const drawer = await element('sbom-inventory-drawer');

    expect(drawer).toHaveAttribute('data-state', 'closed');
    expect(drawer).toHaveTextContent(component.component_name);
    expect(appRows()).toHaveLength(1);
  });

  it('starts over for a component opened while the drawer still slides away', async () => {
    animateClosing();

    const inventory = [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()];

    const { user, spies } = await openInventory(inventoryPath('junit'), {
      inventory,
      inventoryProjects: apps(1),
    });

    await pressFirstComponent(user);
    await user.click(await element('sbom-inventory-history'));
    expect(query('sbom-inventory-history')).toBeChecked();

    await user.keyboard('{Escape}');
    fireEvent.click(rows()[1]);

    await waitFor(() =>
      expect(query('sbom-inventory-drawer-name')).toHaveTextContent(inventory[1].component_name)
    );

    expect(query('sbom-inventory-history')).not.toBeChecked();

    await waitFor(() => {
      const request = spies.inventoryProjects.mock.calls.at(-1)?.[0];

      expect(request?.url.pathname).toContain(String(inventory[1].id));
      expect(request?.params.has('history')).toBe(false);
    });
  });
});
