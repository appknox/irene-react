import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SBOM_SCAN_STATUS } from '@irene/api/services/sbom';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildApiSbomFile,
  buildApiSbomProject,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { renderWithProviders } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';

import { Sbom } from '.';

const APPS = '/dashboard/sbom/apps';

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (address: string) => window.history.replaceState({}, '', address);

/** The platform filter, which is not drawn until the screen has resolved its first address. */
const platformSelect = () =>
  document.querySelector<HTMLElement>('[data-test-sbom-apps-platform-select]');

const rows = () => document.querySelectorAll<HTMLElement>('[data-slot="table-row"]');

/** An app whose latest scan is completed, as the list endpoint answers it. */
const scannedApp = () => {
  const scan = buildApiSbomFile({ status: SBOM_SCAN_STATUS.COMPLETED });

  return buildApiSbomProject({ latest_sb_file: scan.id, latest_sb_file_detail: scan });
};

describe('the SBOM screen as a host mounts it', () => {
  const hostTitle = 'SCA';

  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ sbom: true });
    document.title = hostTitle;
    hostIsAt(APPS);
  });

  afterEach(() => {
    setHostNavigation(undefined);
    clearStoredSession();
    hostIsAt('/');
    vi.restoreAllMocks();
  });

  it('opens the page the address names', async () => {
    const spies = mockSbomModule({ projects: [scannedApp()] });

    hostIsAt(`${APPS}?app_limit=25&app_offset=25&app_platform=${ENUMS.PLATFORM.IOS}`);
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(spies.projects).toHaveBeenCalled());

    const { params } = spies.projects.mock.calls[0][0];

    expect(params.get('limit')).toBe('25');
    expect(params.get('offset')).toBe('25');
    expect(params.get('platform')).toBe(String(ENUMS.PLATFORM.IOS));
  });

  it('replaces the address when a filter changes', async () => {
    const user = userEvent.setup();
    const pushState = vi.spyOn(window.history, 'pushState');

    mockSbomModule({ projects: [scannedApp()] });
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(platformSelect()).not.toBeNull());
    await user.click(platformSelect() as HTMLElement);
    await user.click(await screen.findByRole('option', { name: akMT('ios') }));

    await waitFor(() =>
      expect(window.location.search).toContain(`app_platform=${ENUMS.PLATFORM.IOS}`)
    );

    expect(window.location.pathname).toBe(APPS);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('hands a row that opens scan details to the host', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const project = scannedApp();

    setHostNavigation(onNavigate);
    mockSbomModule({ projects: [project] });
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByText(project.package_name));

    expect(onNavigate).toHaveBeenCalledWith(
      `${APPS}/${project.id}/scans/${project.latest_sb_file}`
    );

    expect(window.location.pathname).toBe(APPS);
  });

  it('links the past analyses entry of a row to the address the host serves', async () => {
    const user = userEvent.setup();
    const project = scannedApp();

    mockSbomModule({ projects: [project] });
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByRole('button', { name: akMT('actions') }));

    expect(await screen.findByText(akMT('sbomModule.pastSbomAnalyses'))).toBeVisible();

    expect(
      document.querySelector('[data-test-sbom-apps-action-menu-item="past-analyses"]')
    ).toHaveAttribute('href', `${APPS}/${project.id}/scans`);
  });

  it('names the browser tab for the open page', async () => {
    mockSbomModule({ projects: [scannedApp()] });
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(document.title).toBe(`${akMT('apps').trim()} | ${akMT('SBOM')}`));
  });
});
