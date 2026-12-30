import { faker } from '@faker-js/faker';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  SBOM_COMPONENT_EXPORT_STATUS,
  type ApiSbomInventoryComponent,
} from '@irene/api/services/sbom';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  INVENTORY,
  inventoryPath,
  pressFirstComponent,
  searchBox,
} from '@tests/sbom-component-inventory';

import { buildApiSbomComponentExport, buildApiSbomInventoryComponent } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { mockSbomModule, type SbomFixture } from '@tests/sbom';
import { trailSteps } from '@tests/sbom-component-insights';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';

import { Sbom } from '.';

setUpScanDetailsSession();

const askHost = vi.fn<(address: string) => void>();

/** The address bar, without the origin. */
const address = () => `${window.location.pathname}${window.location.search}`;

const addressSearch = () => Object.fromEntries(new URLSearchParams(window.location.search));

/** Mounts the screen the way the host does, at an address, with the module answering from a fixture. */
function mountAt(at: string, fixture: Partial<SbomFixture> = {}) {
  const spies = mockSbomModule(fixture);

  setHostNavigation(askHost);
  window.history.replaceState({ path: at }, '', at);

  return { spies, user: userEvent.setup(), ...renderWithProviders(<Sbom />) };
}

const buildComponents = (count: number): ApiSbomInventoryComponent[] =>
  Array.from({ length: count }, () => buildApiSbomInventoryComponent());

afterEach(() => {
  setHostNavigation(undefined);
  askHost.mockReset();
  vi.restoreAllMocks();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('the embedded component inventory at an address', () => {
  it('opens at the search, the type and the page the address names, asking the host nothing', async () => {
    const search = faker.string.alpha(8);

    const at = inventoryPath(search, {
      component_limit: '10',
      component_offset: '10',
      component_type: 'library',
    });

    const { spies } = mountAt(at, { inventory: buildComponents(12) });

    expect(await searchBox()).toHaveValue(search);
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(query('sbom-inventory-type-filter')).toHaveTextContent(akMT('library'));

    expect(Object.fromEntries(spies.inventory.mock.calls[0][0].params)).toEqual({
      limit: '10',
      offset: '10',
      q: search,
      component_type: 'library',
    });

    expect(spies.inventory).toHaveBeenCalledTimes(1);

    expect(trailSteps()).toEqual([
      akMT('sbomModule.scaBreadcrumbTitle'),
      akMT('sbomModule.allComponents'),
    ]);

    await waitFor(() =>
      expect(document.title).toBe(
        `${akMT('sbomModule.componentInventory.title')} | ${akMT('SBOM')}`
      )
    );

    expect(address()).toBe(at);
    expect(askHost).not.toHaveBeenCalled();
  });

  it.each(['1.10', '1234', 'true', 'a b', 'a&b=c #1%'])(
    'keeps the search for "%s" through a reload of the address it wrote',
    async (text) => {
      const { user, unmount } = mountAt(INVENTORY);

      await user.type(await searchBox(), text);
      await waitFor(() => expect(window.location.search).toContain('component_query='));
      unmount();
      renderWithProviders(<Sbom />);

      expect(await searchBox()).toHaveValue(text);
    }
  );

  it('keeps and sends a type it does not know', async () => {
    const at = inventoryPath(faker.string.alpha(8), { component_type: 'firmware' });
    const { spies } = mountAt(at);

    await waitFor(() => expect(spies.inventory).toHaveBeenCalledTimes(1));

    expect(spies.inventory.mock.calls[0][0].params.get('component_type')).toBe('firmware');
    expect(query('sbom-inventory-type-filter')).toHaveTextContent(akMT('sbomModule.componentType'));
    expect(address()).toBe(at);
  });
});

describe('a change of the embedded component inventory', () => {
  it('replaces the address for a search, a type and a page, and asks the host nothing', async () => {
    const { user } = mountAt(`${INVENTORY}?component_limit=10`, { inventory: buildComponents(12) });
    const entries = window.history.length;
    const pushState = vi.spyOn(window.history, 'pushState');
    const search = faker.string.alpha(8);

    await user.type(await searchBox(), search);
    await waitFor(() => expect(rows()).toHaveLength(10));

    await user.click(await element('sbom-inventory-type-filter'));
    await user.click(await screen.findByRole('radio', { name: akMT('library') }));
    await waitFor(() => expect(addressSearch()).toHaveProperty('component_type', 'library'));
    await waitFor(() => expect(rows()).toHaveLength(10));

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    await waitFor(() =>
      expect(addressSearch()).toEqual({
        component_limit: '10',
        component_offset: '10',
        component_query: search,
        component_type: 'library',
      })
    );

    expect(window.location.pathname).toBe(INVENTORY);
    expect(window.history).toHaveLength(entries);
    expect(pushState).not.toHaveBeenCalled();
    expect(askHost).not.toHaveBeenCalled();
  });

  /* irene's router writes no address its entry's state already names. */
  it('names the new address in the state of the entry', async () => {
    const { user } = mountAt(inventoryPath(faker.string.alpha(8)));

    await user.click(await element('sbom-inventory-search-clear'));
    await waitFor(() => expect(addressSearch()).not.toHaveProperty('component_query'));

    expect(window.history.state).toHaveProperty('path', address());
  });
});

describe('the drawer of the embedded component inventory', () => {
  it('opens the file of an export that the websocket finishes', async () => {
    const openWindow = vi.spyOn(window, 'open').mockReturnValue(null);
    const { PENDING, COMPLETED } = SBOM_COMPONENT_EXPORT_STATUS;
    const started = buildApiSbomComponentExport({ status: PENDING, download_url: null });
    const done = buildApiSbomComponentExport({ id: started.id, status: COMPLETED });
    const [component] = buildComponents(1);

    const { spies, user } = mountAt(inventoryPath(component.component_name), {
      inventory: [component],
      componentExport: started,
    });

    await pressFirstComponent(user);
    await user.click(await element('sbom-inventory-download'));
    await waitFor(() => expect(spies.inventoryExport).toHaveBeenCalledTimes(1));
    act(() => publishWebsocketRecord('sbom-component-export', { ...done }));

    await waitFor(() => expect(openWindow).toHaveBeenCalledWith(done.download_url, '_blank'));
  });
});
