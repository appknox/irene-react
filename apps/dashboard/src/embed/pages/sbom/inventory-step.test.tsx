import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { readTrail, saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';

import { renderWithProviders } from '@tests/render';
import { INVENTORY, inventoryPath, searchBox } from '@tests/sbom-component-inventory';
import { mountUnderHost } from '@tests/sbom-embed-host';
import { answerInventory } from '@tests/sbom-inventory-embed';
import { element, setUpScanDetailsSession } from '@tests/sbom-scan-details';

import { Sbom } from '.';

setUpScanDetailsSession();

const INVENTORY_ROUTE = 'authenticated.dashboard.sbom.component-inventory';

let host: ReturnType<typeof mountUnderHost> | undefined;

afterEach(() => {
  host?.leave();
  host = undefined;
  setHostNavigation(undefined);
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

/** The address bar, without the origin. */
const address = () => `${window.location.pathname}${window.location.search}`;

/** The address the recorded trail gives the inventory's step. */
const recordedStep = () => readTrail()?.items.find(({ route }) => route === INVENTORY_ROUTE)?.to;

/** Hears of a step to an address, as the screen does while irene has not taken it down yet. */
const stepTo = (to: string) =>
  act(async () => {
    window.history.replaceState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

describe('the inventory step left for irene to record', () => {
  it.each(['junit', '1.10', 'a b', 'a&b=c #1%'])(
    'names the search for "%s" before irene hears of the step',
    async (text) => {
      const user = userEvent.setup();
      const { page } = answerInventory();
      const heard: (string | undefined)[] = [];
      const irene = () => heard.push(recordedStep());

      /* irene's router starts before it mounts anything. */
      window.addEventListener('popstate', irene);
      window.history.replaceState({}, '', INVENTORY);
      renderWithProviders(<Sbom />);
      await user.type(await searchBox(), text);
      await waitFor(() => expect(window.location.search).toContain('component_query='));
      const searched = address();

      await stepTo(page.path);
      window.removeEventListener('popstate', irene);

      expect(heard).toEqual([searched]);
    }
  );

  it('is not written for a step to another search of the inventory', async () => {
    answerInventory();
    window.history.replaceState({}, '', inventoryPath('okhttp'));
    renderWithProviders(<Sbom />);
    await searchBox();
    const before = recordedStep();

    await stepTo(inventoryPath('junit'));
    await waitFor(async () => expect(await searchBox()).toHaveValue('junit'));

    expect(recordedStep()).toBe(before);
  });

  it('is not written as irene takes the page down for a move of its own', async () => {
    answerInventory();
    window.history.replaceState({}, '', inventoryPath('okhttp'));
    const { unmount } = renderWithProviders(<Sbom />);

    await searchBox();
    const items = [{ title: akMT('SBOM'), route: INVENTORY_ROUTE }];

    saveTrail(INVENTORY_ROUTE, items);
    unmount();

    expect(readTrail()?.items).toEqual(items);
  });

  it('is what "All Components" of the trail hands to irene', async () => {
    const user = userEvent.setup();
    const { overview } = answerInventory();
    const searched = inventoryPath('okhttp');

    host = mountUnderHost(overview);
    host.asked.mockClear();
    await element('sbom-component-page');
    host.leave();

    saveTrail('authenticated.dashboard.sbom.component-details', [
      { title: akMT('sbomModule.allComponents'), route: INVENTORY_ROUTE, to: searched },
      {
        title: akMT('sbomModule.componentDetails'),
        route: 'authenticated.dashboard.sbom.component-details',
      },
    ]);

    host = mountUnderHost(overview);
    await element('sbom-component-page');

    await user.click(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', {
        name: akMT('sbomModule.allComponents'),
      })
    );

    expect(await searchBox()).toHaveValue('okhttp');
    expect(host.asked).toHaveBeenCalledExactlyOnceWith(searched);
  });
});
