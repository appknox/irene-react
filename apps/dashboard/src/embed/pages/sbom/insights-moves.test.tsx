import { faker } from '@faker-js/faker';
import { act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { readTrail, saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';

import {
  buildCveAudits,
  idOf,
  insightsPath,
  shownId,
  trailSteps,
} from '@tests/sbom-component-insights';

import { renderWithProviders } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { mountUnderHost } from '@tests/sbom-embed-host';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';

import { Sbom } from '.';

setUpScanDetailsSession();

const INSIGHTS_ROUTE = 'authenticated.dashboard.sbom.component-insights';

/** The address bar, without the origin. */
const address = () => `${window.location.pathname}${window.location.search}`;

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

/** Steps the browser, and waits until it is there. */
const step = async (by: 'back' | 'forward', to: string) => {
  act(() => window.history[by]());
  await waitFor(() => expect(address()).toBe(to));
};

/** Opens the first vulnerability's insights from its row on the vulnerabilities tab. */
async function pressViewInsight(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await element('sbom-vulnerability-toggle'));
  await user.click(await element('sbom-vulnerability-insight-link'));
  await element('sbom-insights-page');
}

/** A component with three vulnerabilities, its insights at each of them, and its requests. */
function buildInsights() {
  const audits = buildCveAudits(3).map((audit) => ({
    ...audit,
    reachability: { verdict: 'NO_PATH_FOUND' as const },
  }));

  const page = buildComponentPage({ vulnerabilities: audits });
  const spies = mockComponentPage(page);
  const ids = audits.map(idOf);
  const at = (id: string | undefined) => `${insightsPath(page)}?vuln=${id}`;

  return { page, spies, ids, at, details: `${page.base}/0/vulnerabilities` };
}

let host: ReturnType<typeof mountUnderHost> | undefined;

const askHost = vi.fn<(address: string) => void>();

afterEach(() => {
  host?.leave();
  host = undefined;
  setHostNavigation(undefined);
  askHost.mockReset();
  window.history.replaceState({}, '', '/');
});

describe('moving to and from the insights under irene', () => {
  it('goes from the details to an insight, pages, and steps Back and Forward to where the reader was', async () => {
    const user = userEvent.setup();
    const { spies, ids, at, details } = buildInsights();

    host = mountUnderHost(details);
    await pressViewInsight(user);
    const [opened, next] = [shownId(), ids[ids.indexOf(shownId() ?? '') + 1]];

    expect(address()).toBe(at(opened));
    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(address()).toBe(at(next)));

    await step('back', details);
    await element('sbom-component-page');
    expect(query('sbom-insights-page')).toBeNull();

    await step('forward', at(next));
    await waitFor(() => expect(shownId()).toBe(next));
    expect(query('sbom-component-page')).toBeNull();

    expect(host.asked).toHaveBeenCalledExactlyOnceWith(at(opened));
    expect(host.believes()).toBe(at(next));
    expect(host.mounted).toHaveBeenCalledTimes(4);
    expect(spies.component).toHaveBeenCalledTimes(4);
  });

  it('leaves the page in one press of Back, however far the reader paged', async () => {
    const user = userEvent.setup();
    const { page, ids, at } = buildInsights();

    window.history.pushState({ path: page.scan.path }, '', page.scan.path);
    host = mountUnderHost(insightsPath(page));

    for (const id of ids.slice(1)) {
      await user.click(await element('sbom-finding-pager-next'));
      await waitFor(() => expect(address()).toBe(at(id)));
    }

    await step('back', page.scan.path);
    await element('sbom-scan-details-page');
  });
});

describe('leaving the insights by their trail under irene', () => {
  it('hands the scan step of the trail to irene after paging', async () => {
    const user = userEvent.setup();
    const { page, ids, at } = buildInsights();

    host = mountUnderHost(insightsPath(page));
    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(address()).toBe(at(ids[1])));

    const link = document.querySelectorAll<HTMLElement>('[data-test-breadcrumb-link]')[1];

    await user.click(link);
    await element('sbom-scan-details-page');
    expect(host.asked).toHaveBeenCalledExactlyOnceWith(`${page.scan.path}?tab=complete`);
  });
});

describe('the insights step left for irene to record', () => {
  it('names the vulnerability the reader paged to', async () => {
    const user = userEvent.setup();
    const { ids, at } = buildInsights();

    window.history.replaceState({}, '', at(ids[0]));
    const { unmount } = renderWithProviders(<Sbom />);

    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(address()).toBe(at(ids[1])));
    unmount();

    expect(readTrail()?.items.at(-1)).toMatchObject({ route: INSIGHTS_ROUTE, to: at(ids[1]) });
  });

  it('is written as the page is left, not as the reader pages', async () => {
    const user = userEvent.setup();
    const { ids, at } = buildInsights();

    window.history.replaceState({}, '', at(ids[0]));
    const { unmount } = renderWithProviders(<Sbom />);

    await element('sbom-insights-page');
    const written = vi.spyOn(Storage.prototype, 'setItem');
    const naming = (id: string) => written.mock.calls.filter(([, value]) => value.includes(at(id)));

    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(address()).toBe(at(ids[1])));
    expect(ids.flatMap(naming)).toHaveLength(0);

    unmount();
    expect(naming(ids[1])).toHaveLength(1);
    expect(naming(ids[0])).toHaveLength(0);
    written.mockRestore();
  });

  it.each([
    ['component', 2],
    ['parent', 3],
  ])('is left alone where the trail ends at the insights of another %s', async (_, position) => {
    const { ids, at } = buildInsights();

    window.history.replaceState({}, '', at(ids[0]));
    const { unmount } = renderWithProviders(<Sbom />);

    await element('sbom-insights-page');
    const items = structuredClone(readTrail()?.items ?? []);

    items.at(-1)?.models?.splice(position, 1, `${faker.number.int({ min: 1000 })}`);
    saveTrail(INSIGHTS_ROUTE, items);
    unmount();

    expect(readTrail()?.items).toEqual(items);
  });

  it('is left alone in a trail that has moved on to another page', async () => {
    const { page } = buildInsights();
    const items = [{ title: 'SCA', route: 'authenticated.dashboard.sbom.apps', to: '/x' }];

    window.history.replaceState({}, '', insightsPath(page));
    const { unmount } = renderWithProviders(<Sbom />);

    await element('sbom-insights-page');
    expect(trailSteps()).toHaveLength(3);
    saveTrail('authenticated.dashboard.sbom.apps', items);
    unmount();

    expect(readTrail()?.items).toEqual(items);
  });
});

/** Steps the browser, with irene's own listener first where it takes the screen down. */
const stepTo = (to: string, takeDown?: () => void) =>
  act(async () => {
    window.history.replaceState({}, '', to);

    if (takeDown) {
      setTimeout(takeDown, 0);
    }

    window.dispatchEvent(new PopStateEvent('popstate'));
  });

/* irene takes a screen down a tick after it hears of the step, so the screen hears of it too. */
describe('a step between the insights and another page while the screen left is still up', () => {
  it.each([
    ['the insights to the details', 'insights', 'overview'],
    ['the details to the insights', 'overview', 'insights'],
  ])('reads and draws nothing of the next page, from %s', async (_, from, to) => {
    const { page, spies } = buildInsights();

    setHostNavigation(askHost);
    window.history.replaceState({}, '', `${page.base}/0/${from}`);
    const { unmount } = renderWithProviders(<Sbom />);

    await element(from === 'insights' ? 'sbom-insights-page' : 'sbom-component-page');
    spies.component.mockClear();
    await stepTo(`${page.base}/0/${to}`, unmount);
    await wait(50);

    expect(spies.component).not.toHaveBeenCalled();
    expect(askHost).not.toHaveBeenCalled();
    expect(address()).toBe(`${page.base}/0/${to}`);
  });
});

describe('the insights where no host makes the move', () => {
  it('opens an insight in place where there is no host to ask, and goes Back to the details', async () => {
    const user = userEvent.setup();
    const { ids, at, details } = buildInsights();

    window.history.pushState({}, '', details);
    renderWithProviders(<Sbom />);
    await pressViewInsight(user);
    await waitFor(() => expect(address()).toBe(at(ids.find((id) => id === shownId()))));

    await step('back', details);
    await element('sbom-component-page');
    expect(address()).toBe(details);
  });

  it('opens the page itself where irene leaves the screen up', async () => {
    const { page, spies } = buildInsights();

    setHostNavigation(askHost);
    window.history.replaceState({}, '', insightsPath(page));
    renderWithProviders(<Sbom />);
    await element('sbom-insights-page');
    spies.component.mockClear();
    await stepTo(page.path);

    await element('sbom-component-page');
    expect(address()).toBe(page.path);

    /* The mount is the details' from here on, so a step to the other tab keeps it. */
    await stepTo(`${page.base}/0/vulnerabilities`);
    await element('sbom-vulnerabilities');
    expect(spies.component).toHaveBeenCalledTimes(1);

    await stepTo(insightsPath(page));
    await element('sbom-insights-page');
    expect(askHost).not.toHaveBeenCalled();
  });
});
