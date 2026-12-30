import { faker } from '@faker-js/faker';
import { act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';

import { renderWithProviders } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { insightsPath } from '@tests/sbom-component-insights';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';

import { Sbom } from '.';

setUpScanDetailsSession();

/* Two pages of irene's, one of them a file's, which the SBOM pages link to. */
const HOST_PAGES = ['/partner/clients', `/dashboard/file/${faker.number.int({ max: 9999 })}`];

const askHost = vi.fn<(address: string) => void>();
const pathname = () => window.location.pathname;

/** Longer than the tick after which the screen looks at the address again. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

/** Hears of steps to the addresses, one straight after the other. */
const stepThrough = (...addresses: string[]) =>
  act(async () => {
    for (const address of addresses) {
      window.history.replaceState({}, '', address);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  });

/** Opens a component's insights and forgets the requests that took. */
async function openInsights() {
  const page = buildComponentPage();
  const spies = mockComponentPage(page);
  const insights = insightsPath(page);

  const open = async () => {
    renderWithProviders(<Sbom />);
    await element('sbom-insights-page');
    spies.component.mockClear();
  };

  return { page, spies, insights, open };
}

beforeEach(() => setHostNavigation(askHost));

afterEach(() => {
  setHostNavigation(undefined);
  askHost.mockReset();
  window.history.replaceState({}, '', '/');
});

/* irene leaves the screen up while it reads what a page without a loading state waits for. */
describe.each(HOST_PAGES)('a step from the insights to %s while irene is still at work', (to) => {
  it.each(['back', 'forward'] as const)('leaves the address to irene, by %s', async (by) => {
    const { spies, insights, open } = await openInsights();

    window.history.pushState({}, '', by === 'back' ? to : insights);
    window.history.pushState({}, '', by === 'back' ? insights : to);

    if (by === 'forward') {
      window.history.back();
      await waitFor(() => expect(pathname()).toBe(insights));
    }

    await open();
    const entries = window.history.length;

    act(() => window.history[by]());
    await waitFor(() => expect(pathname()).toBe(to));
    await settle();

    expect(pathname()).toBe(to);
    expect(window.history).toHaveLength(entries);
    expect(askHost).not.toHaveBeenCalled();
    expect(spies.component).not.toHaveBeenCalled();
    expect(query('sbom-insights-page')).not.toBeNull();
  });

  it('leaves the address to irene where it is the second of two quick steps', async () => {
    const { page, spies, insights, open } = await openInsights();

    window.history.replaceState({}, '', insights);
    await open();
    const entries = window.history.length;

    await stepThrough(page.path, to);
    await settle();

    expect(pathname()).toBe(to);
    expect(window.history).toHaveLength(entries);
    expect(askHost).not.toHaveBeenCalled();
    expect(spies.component).not.toHaveBeenCalled();

    /* The reader steps back before irene has drawn its page. */
    await stepThrough(insights);
    await element('sbom-insights-page');
    expect(spies.component).toHaveBeenCalledTimes(1);
    expect(askHost).not.toHaveBeenCalled();
  });

  it('opens the details, read once, where they are the second of two quick steps', async () => {
    const { page, spies, insights, open } = await openInsights();

    window.history.replaceState({}, '', insights);
    await open();
    await stepThrough(to, page.path);
    await element('sbom-component-page');
    await settle();

    expect(pathname()).toBe(page.path);
    expect(spies.component).toHaveBeenCalledTimes(1);
    expect(askHost).not.toHaveBeenCalled();
  });
});
