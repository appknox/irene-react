import { faker } from '@faker-js/faker';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import {
  buildScan,
  element,
  mockScan,
  query,
  setUpScanDetailsSession,
  type Scan,
} from '@tests/sbom-scan-details';

import { renderWithProviders } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';

import { Sbom } from '.';
import { handOverCrossing } from './host-crossing';

const APPS = '/dashboard/sbom/apps';

setUpScanDetailsSession();

/** Mounts the screen the way the host does, at the given address. */
function mountAt(address: string) {
  window.history.replaceState({}, '', address);

  return renderWithProviders(<Sbom />);
}

/** Steps the browser to an address, as Back or Forward does. */
const stepTo = (address: string) =>
  act(async () => {
    window.history.replaceState({}, '', address);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

const trailLink = () => screen.findByRole('link', { name: akMT('sbomModule.scaBreadcrumbTitle') });

describe('crossing from one of the host’s SBOM routes to another', () => {
  const askHost = vi.fn<(address: string) => void>();
  let scan: Scan;

  beforeEach(() => {
    scan = buildScan();
    setHostNavigation(askHost);
  });

  afterEach(() => {
    setHostNavigation(undefined);
    askHost.mockReset();
    window.history.replaceState({}, '', '/');
  });

  it('hands the SCA crumb to the host and leaves the scan as it was', async () => {
    const user = userEvent.setup();
    const spies = mockScan(scan, { projects: [scan.project] });

    mountAt(scan.path);
    await user.click(await trailLink());

    await waitFor(() => expect(askHost).toHaveBeenCalledExactlyOnceWith(APPS));

    expect(window.location.pathname).toBe(scan.path);
    expect(query('sbom-scan-details-page')).not.toBeNull();
    expect(spies.projects).not.toHaveBeenCalled();
  });

  it('hands a link to another page to the host before reading anything for it', async () => {
    const user = userEvent.setup();
    const spies = mockScan(scan);
    const pastAnalyses = `${APPS}/${scan.project.id}/scans`;

    mountAt(scan.path);
    await user.click(await element('sbom-scan-past-analyses'));

    await waitFor(() => expect(askHost).toHaveBeenCalledExactlyOnceWith(pastAnalyses));

    expect(window.location.pathname).toBe(scan.path);
    expect(spies.projectFiles).not.toHaveBeenCalled();
  });

  /* irene may refuse or abandon the transition it was asked for, and the screen stays up. */
  it('still follows the reader after the host abandons a transition', async () => {
    const user = userEvent.setup();

    mockScan(scan);
    mountAt(`${scan.path}?view_type=list`);

    await user.click(await trailLink());
    await waitFor(() => expect(askHost).toHaveBeenCalledTimes(1));

    await user.type(await element('sbom-scan-search'), 'a');
    await waitFor(() => expect(window.location.search).toContain('component_query=a'));

    await user.click(await element('sbom-scan-past-analyses'));

    await waitFor(() =>
      expect(askHost).toHaveBeenLastCalledWith(`${APPS}/${scan.project.id}/scans`)
    );

    await user.click(await trailLink());
    await waitFor(() => expect(askHost).toHaveBeenLastCalledWith(APPS));

    expect(window.location.pathname).toBe(scan.path);
  });

  it('opens the page in place where there is no host to ask', async () => {
    const user = userEvent.setup();
    const spies = mockScan(scan, { projects: [scan.project] });

    setHostNavigation(undefined);
    mountAt(scan.path);
    await user.click(await trailLink());

    await waitFor(() => expect(window.location.pathname).toBe(APPS));
    await waitFor(() => expect(spies.projects).toHaveBeenCalled());
  });

  it('draws the page the address names at first mount without asking the host', async () => {
    mockScan(scan);
    mountAt(scan.path);

    await element('sbom-scan-details-page');

    expect(askHost).not.toHaveBeenCalled();
  });

  it('opens the page Back or Forward names in place', async () => {
    const spies = mockScan(scan, { projects: [scan.project] });

    mountAt(scan.path);
    await element('sbom-scan-details-page');
    await stepTo(APPS);

    await waitFor(() => expect(spies.projects).toHaveBeenCalled());
    await waitFor(() => expect(query('sbom-scan-details-page')).toBeNull());

    expect(askHost).not.toHaveBeenCalled();
  });

  /* The scan's screen hears Back too, and reads the component where irene has not taken it down yet. */
  it('reads and draws a component Back names while the scan is still up, asking the host nothing', async () => {
    const page = buildComponentPage();
    const spies = mockComponentPage(page);

    mountAt(page.scan.path);
    await element('sbom-scan-details-page');
    await stepTo(page.path);

    expect(await element('sbom-component-title')).toHaveTextContent(page.component.name);
    expect(window.location.pathname).toBe(page.path);
    expect(askHost).not.toHaveBeenCalled();
    expect(spies.component).toHaveBeenCalledExactlyOnceWith(String(page.component.id));
  });

  /* irene draws these, its not-found page the first, so stepping to one must not send the reader anywhere else. */
  it.each([() => `${scan.path}/components/7/0/unknown`, () => `/dashboard/file/${scan.build.id}`])(
    'leaves an address irene draws as it is when the browser steps to it',
    async (addressOf) => {
      mockScan(scan, { projects: [scan.project] });

      mountAt(scan.path);
      await element('sbom-scan-details-page');
      await stepTo(addressOf());

      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

      expect(askHost).not.toHaveBeenCalled();
      expect(window.location.pathname).toBe(addressOf());
    }
  );
});

describe('handOverCrossing', () => {
  const askHost = vi.fn<(address: string) => void>();
  const projectId = faker.string.numeric(4);
  const scans = `${APPS}/${projectId}/scans`;

  beforeEach(() => {
    setHostNavigation(askHost);
    window.history.replaceState({}, '', APPS);
  });

  afterEach(() => {
    setHostNavigation(undefined);
    askHost.mockReset();
    window.history.replaceState({}, '', '/');
  });

  it('leaves a preload alone, which opens nothing', () => {
    const location = { pathname: scans, href: scans };

    expect(handOverCrossing({ location, preload: true })).toBeUndefined();
    expect(askHost).not.toHaveBeenCalled();
  });

  it('reads an address ending in a slash as the same page', () => {
    const location = { pathname: `${APPS}/`, href: `${APPS}/` };

    expect(handOverCrossing({ location, preload: false })).toBeUndefined();
    expect(askHost).not.toHaveBeenCalled();
  });

  it('hands the host the whole address of another page', () => {
    const href = `${scans}?scan_offset=${faker.number.int({ min: 10, max: 90 })}`;

    void handOverCrossing({ location: { pathname: scans, href }, preload: false });

    expect(askHost).toHaveBeenCalledExactlyOnceWith(href);
  });
});
