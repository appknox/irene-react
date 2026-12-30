import { faker } from '@faker-js/faker';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';

import {
  buildScan,
  element,
  mockScan,
  query,
  rows,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { buildApiSbomFile, buildApiSbomProject } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { mountUnderHost } from '@tests/sbom-embed-host';

import { Sbom } from '.';

setUpScanDetailsSession();

const APPS = '/dashboard/sbom/apps';

/** Where React leaves a list's address for irene. */
const LIST_LEFT_KEY = 'irene:sbom-list-left';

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

const searchBox = () => element('sbom-apps-search-input');
const buildApps = (count: number) => Array.from({ length: count }, () => buildApiSbomProject());

/** An app with more past analyses than one page holds, and a scan of it. */
function answerPastAnalyses() {
  const scan = buildScan();

  const projectFiles = Array.from({ length: 12 }, () =>
    buildApiSbomFile({ sb_project: scan.project.id })
  );

  return {
    scan,
    spies: mockScan(scan, { projectFiles }),
    path: `${APPS}/${scan.project.id}/scans`,
  };
}

/** Opens the second page of the open list and waits until the address names it. */
async function openSecondPage(user: ReturnType<typeof userEvent.setup>, offsetParam: string) {
  await waitFor(() => expect(rows()).toHaveLength(10));
  await user.click(screen.getByRole('button', { name: akMT('next') }));
  await waitFor(() => expect(window.location.search).toContain(`${offsetParam}=10`));
}

/** Hears of a step to an address, as the screen does while irene has not taken it down yet. */
const stepTo = (to: string) =>
  act(async () => {
    window.history.replaceState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

describe('pressing SCA in the sidebar with the apps list open', () => {
  it('shows the list the new address names, not the one left', async () => {
    const spies = mockSbomModule({ projects: buildApps(12) });

    host = mountUnderHost(`${APPS}?app_query=${faker.string.alpha(6)}&app_offset=10`);
    await waitFor(() => expect(spies.projects).toHaveBeenCalledTimes(1));
    host.pressSca();

    await waitFor(async () => expect(await searchBox()).toHaveValue(''));
    await waitFor(() => expect(spies.projects).toHaveBeenCalledTimes(2));

    const { params } = spies.projects.mock.calls[1][0];

    expect(Object.fromEntries(params)).toMatchObject({ offset: '0', q: '' });
    expect(address()).toBe(`${APPS}?app_offset=0`);
    expect(host.mounted).toHaveBeenCalledTimes(2);
  });

  it('leaves the list and its address as they are where irene believes it is there', async () => {
    const user = userEvent.setup();

    mockSbomModule({ projects: buildApps(12) });
    host = mountUnderHost(`${APPS}?app_offset=0`);
    await openSecondPage(user, 'app_offset');
    const paged = address();

    host.pressSca();

    expect(address()).toBe(paged);
    expect(host.mounted).toHaveBeenCalledTimes(1);
  });

  /* irene's router writes no address its entry's state already names. */
  it('writes the first page where the entry was opened at it and paged since', async () => {
    const user = userEvent.setup();
    const { scan } = answerPastAnalyses();

    mockScan(scan, { projects: buildApps(12) });

    const first = `${APPS}?app_limit=10&app_offset=0`;

    host = mountUnderHost(first);
    await openSecondPage(user, 'app_offset');
    const paged = address();

    act(() => host?.asked(scan.path));
    await element('sbom-scan-details-page');
    act(() => window.history.back());
    await waitFor(() => expect(host?.believes()).toBe(paged));
    await searchBox();

    host.pressSca(first);

    await waitFor(() => expect(address()).toBe(first));
  });
});

describe('a change of the apps list under irene', () => {
  it('keeps the mount for a search and a page', async () => {
    const user = userEvent.setup();

    mockSbomModule({ projects: buildApps(12) });
    host = mountUnderHost(APPS);
    await openSecondPage(user, 'app_offset');
    await user.type(await searchBox(), 'app');
    await waitFor(() => expect(window.location.search).toContain('app_query=app'));

    expect(window.history.state).toHaveProperty('path', address());
    expect(host.mounted).toHaveBeenCalledTimes(1);
    expect(host.asked).not.toHaveBeenCalled();
  });
});

describe('the address of a list left for irene', () => {
  it.each(['junit', '1.10', 'a b', 'a&b=c #1%'])(
    'names the search for "%s" before irene hears of the step',
    async (text) => {
      const user = userEvent.setup();
      const heard: (string | null)[] = [];
      const irene = () => heard.push(window.sessionStorage.getItem(LIST_LEFT_KEY));

      mockSbomModule({ projects: buildApps(1) });

      /* irene's router starts before it mounts anything. */
      window.addEventListener('popstate', irene);
      window.history.replaceState({}, '', APPS);
      renderWithProviders(<Sbom />);
      await user.type(await searchBox(), text);
      await waitFor(() => expect(window.location.search).toContain('app_query='));
      const searched = address();

      await stepTo('/dashboard/projects');
      window.removeEventListener('popstate', irene);

      expect(heard).toEqual([searched]);
    }
  );

  it('names the app and the page of the past analyses left', async () => {
    const user = userEvent.setup();
    const { scan, path } = answerPastAnalyses();

    window.history.replaceState({}, '', path);
    renderWithProviders(<Sbom />);
    await openSecondPage(user, 'scan_offset');
    const paged = address();

    await stepTo(scan.path);

    expect(window.sessionStorage.getItem(LIST_LEFT_KEY)).toBe(paged);
  });

  it('is not written for a step to another view of the same list', async () => {
    mockSbomModule({ projects: buildApps(1) });
    window.history.replaceState({}, '', `${APPS}?app_query=junit`);
    renderWithProviders(<Sbom />);
    await searchBox();

    await stepTo(APPS);
    await waitFor(async () => expect(await searchBox()).toHaveValue(''));

    expect(window.sessionStorage.getItem(LIST_LEFT_KEY)).toBeNull();
  });
});

describe('the way back to a list from a scan', () => {
  it('opens past analyses at the page last left for the app, by the button', async () => {
    const user = userEvent.setup();
    const { scan, path } = answerPastAnalyses();

    host = mountUnderHost(path);
    await openSecondPage(user, 'scan_offset');
    const paged = address();

    act(() => host?.asked(scan.path));
    host.asked.mockClear();
    await user.click(await element('sbom-scan-past-analyses'));

    await waitFor(() => expect(query('sbom-app-scans-page')).not.toBeNull());
    expect(host.asked).toHaveBeenCalledExactlyOnceWith(paged);
    expect(address()).toBe(paged);
  });

  it('opens past analyses of another app at their first page', async () => {
    const user = userEvent.setup();
    const { path } = answerPastAnalyses();

    host = mountUnderHost(path);
    await openSecondPage(user, 'scan_offset');
    host.leave();

    const other = answerPastAnalyses();

    host = mountUnderHost(other.scan.path);
    await user.click(await element('sbom-scan-past-analyses'));

    await waitFor(() => expect(host?.asked).toHaveBeenCalledExactlyOnceWith(other.path));
  });

  it.each(['okhttp', '1.10', 'a b', 'a&b=c #1%'])(
    'hands irene the address it recorded for the SCA step, searched for "%s"',
    async (text) => {
      const user = userEvent.setup();
      const { scan } = answerPastAnalyses();
      const route = 'authenticated.dashboard.sbom.scan-details';

      /* As React's router writes a text that reads as JSON. */
      const written = text === '1.10' ? JSON.stringify(text) : text;
      const filtered = `${APPS}?${new URLSearchParams({ app_query: written }).toString()}`;

      saveTrail(route, [
        {
          title: akMT('sbomModule.scaBreadcrumbTitle'),
          route: 'authenticated.dashboard.sbom.apps',
          to: filtered,
        },
        {
          title: akMT('scanDetails'),
          route,
          models: [String(scan.project.id), String(scan.file.id)],
        },
      ]);

      host = mountUnderHost(scan.path);

      await element('sbom-scan-details-page');

      await user.click(
        within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', {
          name: akMT('sbomModule.scaBreadcrumbTitle'),
        })
      );

      expect(await searchBox()).toHaveValue(text);
    }
  );
});
