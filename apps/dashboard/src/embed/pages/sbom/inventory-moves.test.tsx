import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import {
  appRows,
  INVENTORY,
  inventoryPath,
  pressFirstComponent,
  searchBox,
} from '@tests/sbom-component-inventory';

import { renderWithProviders } from '@tests/render';
import { insightsPath } from '@tests/sbom-component-insights';
import { mountUnderHost } from '@tests/sbom-embed-host';
import { answerInventory } from '@tests/sbom-inventory-embed';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';

import { Sbom } from '.';

setUpScanDetailsSession();

const APPS = '/dashboard/sbom/apps';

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

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

const stepBy = (by: 'back' | 'forward', pathname: string) => {
  act(() => window.history[by]());

  return waitFor(() => expect(window.location.pathname).toBe(pathname));
};

/** Replaces the text in the search box and waits until the address holds it. */
async function search(user: ReturnType<typeof userEvent.setup>, text: string) {
  const box = await searchBox();

  await user.clear(box);
  await user.type(box, text);

  await waitFor(() =>
    expect(new URLSearchParams(window.location.search).get('component_query')).toBe(text)
  );
}

/** Whether the page, its drawer and what the drawer does to the document are gone. */
const expectDrawerGone = async () => {
  await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
  expect(document.querySelector('[data-slot="drawer-overlay"]')).toBeNull();
  expect(document.body).not.toHaveAttribute('data-scroll-locked');
  expect(document.body.style.pointerEvents).not.toBe('none');
};

describe('moving to and from the inventory under irene', () => {
  it.each<{ left: string; params: Record<string, string> }>([
    { left: 'nothing', params: {} },
    { left: 'a search', params: { component_query: '"1.10"', component_type: 'library' } },
    { left: 'only a type', params: { component_type: 'framework' } },
  ])('is opened from the apps list where the reader left $left', async ({ params }) => {
    const user = userEvent.setup();
    const left = `${INVENTORY}?${new URLSearchParams(params).toString()}`.replace(/\?$/, '');

    answerInventory();
    host = mountUnderHost(left);
    await searchBox();
    host.leave();

    host = mountUnderHost(APPS);

    await user.click(
      await screen.findByRole('button', { name: akMT('sbomModule.componentInventory.title') })
    );

    await searchBox();
    expect(host.asked).toHaveBeenCalledExactlyOnceWith(left);
    expect(address()).toBe(left);
    expect(host.mounted).toHaveBeenCalledTimes(2);
  });

  it('goes to an app’s component and steps Back and Forward to where the reader was', async () => {
    const user = userEvent.setup();
    const { found, spies, searches, overview } = answerInventory();

    host = mountUnderHost(INVENTORY);
    await search(user, found.component_name);
    const searched = address();

    await pressFirstComponent(user);
    await waitFor(() => expect(appRows()).toHaveLength(1));
    await user.click(appRows()[0]);
    await element('sbom-component-page');

    expect(address()).toBe(overview);
    expect(host.asked).toHaveBeenCalledExactlyOnceWith(overview);
    expect(spies.component).toHaveBeenCalledTimes(1);
    await expectDrawerGone();

    await stepBy('back', INVENTORY);
    expect(await searchBox()).toHaveValue(found.component_name);
    expect(address()).toBe(searched);
    expect(query('sbom-inventory-drawer')).toBeNull();

    await stepBy('forward', new URL(overview, window.location.origin).pathname);
    await element('sbom-component-page');
    expect(searches).toEqual([found.component_name]);
    expect(spies.component).toHaveBeenCalledTimes(2);
  });

  it('takes the open drawer, its overlay and the scroll lock down on Back', async () => {
    const user = userEvent.setup();
    const { found } = answerInventory();

    window.history.pushState({ path: APPS }, '', APPS);
    host = mountUnderHost(inventoryPath(found.component_name));
    await pressFirstComponent(user);

    await stepBy('back', APPS);
    await waitFor(() => expect(query('sbom-inventory-page')).toBeNull());
    await expectDrawerGone();
  });

  it('never reads a component irene is taking the reader to', async () => {
    const user = userEvent.setup();
    const { found, spies, overview } = answerInventory();
    const askHost = vi.fn<(address: string) => void>();
    const at = inventoryPath(found.component_name);

    setHostNavigation(askHost);
    window.history.replaceState({ path: at }, '', at);
    renderWithProviders(<Sbom />);

    await pressFirstComponent(user);
    await waitFor(() => expect(appRows()).toHaveLength(1));
    await user.click(appRows()[0]);
    await waitFor(() => expect(askHost).toHaveBeenCalledExactlyOnceWith(overview));
    await wait(50);

    expect(spies.component).not.toHaveBeenCalled();
    expect(address()).toBe(at);
  });
});

/** Mounts the screen, and again on `mountAgain`, in place of the first, with the cache they share. */
function mountTwice() {
  const again = vi.fn<() => void>();

  function Mounts() {
    const [mount, setMount] = useState(1);

    again.mockImplementation(() => setMount(2));

    return <Sbom key={mount} />;
  }

  renderWithProviders(<Mounts />);

  return { mountAgain: () => act(() => again()) };
}

/** Hears of a step to an address, as the screen does while irene has not taken it down yet. */
const stepTo = (to: string) =>
  act(async () => {
    window.history.replaceState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

/* irene takes a screen down a tick after it hears of the step, so the screen left hears of it too. */
describe('a step to the inventory while the screen left is still up', () => {
  it('searches once for the page left up and the one irene mounts', async () => {
    const { page, searches } = answerInventory();
    const at = inventoryPath('okhttp');

    window.history.replaceState({}, '', page.path);
    const { mountAgain } = mountTwice();

    await element('sbom-component-page');
    await stepTo(at);
    mountAgain();
    await wait(50);

    expect(await searchBox()).toHaveValue('okhttp');
    expect(searches).toEqual(['okhttp']);
  });

  it('reads nothing where the page left is the insights', async () => {
    const { page, searches } = answerInventory();

    window.history.replaceState({}, '', insightsPath(page));
    const { unmount } = renderWithProviders(<Sbom />);

    await element('sbom-insights-page');
    setTimeout(unmount, 0);
    await stepTo(inventoryPath('okhttp'));
    await wait(50);

    expect(searches).toEqual([]);
    expect(address()).toBe(inventoryPath('okhttp'));
  });
});

describe('a notification pressed while the inventory is open under irene', () => {
  it('searches for its component, whatever the reader has typed since', async () => {
    const user = userEvent.setup();
    const { searches } = answerInventory();

    host = mountUnderHost(inventoryPath('okhttp'));
    await search(user, 'junit');
    host.pressNotification('retrofit');

    await waitFor(async () => expect(await searchBox()).toHaveValue('retrofit'));
    await waitFor(() => expect(searches).toEqual(['okhttp', 'junit', 'retrofit']));
    expect(address()).toBe(inventoryPath('retrofit'));
  });

  it('takes the open drawer, its overlay and the scroll lock down', async () => {
    const user = userEvent.setup();
    const { found } = answerInventory();

    host = mountUnderHost(inventoryPath(found.component_name));
    await pressFirstComponent(user);
    host.pressNotification('retrofit');

    await waitFor(async () => expect(await searchBox()).toHaveValue('retrofit'));
    await expectDrawerGone();
  });

  it.each(['1.10', '1e3', 'null', 'true', '"x"'])(
    'searches for a component named %s as it is written',
    async (name) => {
      const { searches } = answerInventory();

      host = mountUnderHost(INVENTORY);
      await searchBox();
      host.pressNotification(name);

      await waitFor(async () => expect(await searchBox()).toHaveValue(name));
      await waitFor(() => expect(searches).toEqual([name]));
    }
  );

  it('searches again for the component irene believes is open, and Back returns to the reader’s search', async () => {
    const user = userEvent.setup();

    answerInventory();
    host = mountUnderHost(inventoryPath('okhttp'));
    await search(user, 'junit');
    expect(host.believes()).toBe(inventoryPath('okhttp'));

    const searched = address();
    const entries = window.history.length;

    host.pressNotification('okhttp');
    await waitFor(async () => expect(await searchBox()).toHaveValue('okhttp'));
    expect(address()).toBe(inventoryPath('okhttp'));
    expect(window.history).toHaveLength(entries + 1);

    act(() => window.history.back());
    await waitFor(async () => expect(await searchBox()).toHaveValue('junit'));
    expect(address()).toBe(searched);

    act(() => window.history.forward());
    await waitFor(async () => expect(await searchBox()).toHaveValue('okhttp'));
    expect(address()).toBe(inventoryPath('okhttp'));
  });

  it('follows Back itself where irene believes it is already there', async () => {
    const user = userEvent.setup();

    answerInventory();
    host = mountUnderHost(inventoryPath('okhttp'));
    host.pressNotification('retrofit');
    await waitFor(async () => expect(await searchBox()).toHaveValue('retrofit'));
    await stepBy('back', INVENTORY);
    await waitFor(async () => expect(await searchBox()).toHaveValue('okhttp'));
    act(() => window.history.forward());
    await waitFor(async () => expect(await searchBox()).toHaveValue('retrofit'));

    /* The search is replaced by the one of the entry before it. */
    await search(user, 'okhttp');
    act(() => window.history.back());
    await waitFor(() => expect(address()).toBe(inventoryPath('okhttp')));
    expect(await searchBox()).toHaveValue('okhttp');
  });
});
