import { faker } from '@faker-js/faker';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import {
  buildApiSbomFile,
  buildApiSbomInventoryComponent,
  buildApiSbomProject,
} from '@tests/factories';

import {
  buildScan,
  element,
  mockScan,
  rows,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { renderWithProviders } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { buildCveAudits, insightsPath } from '@tests/sbom-component-insights';
import { INVENTORY, searchBox } from '@tests/sbom-component-inventory';

import { Sbom } from '.';

setUpScanDetailsSession();

/* A page of irene's without a loading state, which leaves the screen up while irene reads it. */
const HOST_PAGE = `/dashboard/project/${faker.number.int({ max: 9999 })}/files`;

const askHost = vi.fn<(address: string) => void>();
const address = () => `${window.location.pathname}${window.location.search}`;

/** Longer than a search box waits for its reader to stop typing. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 700)));

/** Mounts the screen at an address, opened from a page of irene's. */
function mountAfterHostPage(at: string) {
  window.history.replaceState({ path: HOST_PAGE }, '', HOST_PAGE);
  window.history.pushState({ path: at }, '', at);
  renderWithProviders(<Sbom />);
}

/** Presses Back to irene's page, which irene is still reading. */
async function stepBack() {
  act(() => window.history.back());
  await waitFor(() => expect(window.location.pathname).toBe(HOST_PAGE));
}

/** Checks that irene's page kept its address and entry, and that irene was asked for nothing. */
async function expectHostPageUntouched() {
  await settle();
  expect(address()).toBe(HOST_PAGE);
  expect(window.history.state).toEqual({ path: HOST_PAGE });
  expect(askHost).not.toHaveBeenCalled();
}

const pressNext = () => fireEvent.click(screen.getByRole('button', { name: akMT('next') }));

beforeEach(() => setHostNavigation(askHost));

afterEach(() => {
  setHostNavigation(undefined);
  askHost.mockReset();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('the inventory changed after Back, while irene reads the page before it', () => {
  const openFound = async () => {
    const inventory = Array.from({ length: 12 }, () => buildApiSbomInventoryComponent());

    mockSbomModule({ inventory });
    mountAfterHostPage(`${INVENTORY}?component_limit=10&component_query=okhttp`);
    await waitFor(() => expect(rows()).toHaveLength(10));
  };

  it('leaves that page its address for a search typed just before', async () => {
    mockSbomModule();
    mountAfterHostPage(INVENTORY);
    await userEvent.setup().type(await searchBox(), 'okhttp');
    await stepBack();

    await expectHostPageUntouched();
  });

  it('leaves that page its address for another page of the list', async () => {
    await openFound();
    await stepBack();
    pressNext();

    await expectHostPageUntouched();
  });

  it('leaves that page its address for a type', async () => {
    const user = userEvent.setup();

    await openFound();
    await user.click(await element('sbom-inventory-type-filter'));
    const library = await screen.findByRole('radio', { name: akMT('library') });

    await stepBack();
    fireEvent.click(library);

    await expectHostPageUntouched();
  });
});

describe('another page changed after Back, while irene reads the page before it', () => {
  it('does not call the reader back to the apps list for a search typed just before', async () => {
    mockSbomModule({ projects: [buildApiSbomProject()] });
    mountAfterHostPage('/dashboard/sbom/apps');
    await userEvent.setup().type(await element('sbom-apps-search-input'), 'app');
    await stepBack();

    await expectHostPageUntouched();
  });

  it('does not call the reader back to past analyses for another page of them', async () => {
    const scan = buildScan();
    const projectFiles = Array.from({ length: 12 }, () => buildApiSbomFile());

    mockScan(scan, { projectFiles });
    mountAfterHostPage(`/dashboard/sbom/apps/${scan.project.id}/scans`);
    await waitFor(() => expect(rows()).toHaveLength(10));
    await stepBack();
    pressNext();

    await expectHostPageUntouched();
  });

  it('does not call the reader back to a scan for a search typed just before', async () => {
    const scan = buildScan();

    mockScan(scan);
    mountAfterHostPage(`${scan.path}?view_type=list`);
    await userEvent.setup().type(await element('sbom-scan-search'), 'okhttp');
    await stepBack();

    await expectHostPageUntouched();
  });

  it('does not call the reader back to the insights for the next vulnerability', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(3) });

    mockComponentPage(page);
    mountAfterHostPage(insightsPath(page));
    const next = await element('sbom-finding-pager-next');

    await stepBack();
    fireEvent.click(next);

    await expectHostPageUntouched();
  });
});
