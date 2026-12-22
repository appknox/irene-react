import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FileEndpoints } from '@irene/api/services/file';
import { ProjectEndpoints } from '@irene/api/services/project';
import { SBOM_SCAN_STATUS } from '@irene/api/services/sbom';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildApiSbomFile,
  buildApiSbomProject,
  buildFile,
  buildProject,
  buildProjectLastFile,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { renderWithProviders } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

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

/**
 * An app whose past analyses are page-sized: the SBOM project, the app it belongs to
 * and the uploaded file every scan ran against, answered by id.
 */
function mockPastAnalyses(scanCount = 1) {
  const app = buildProject({ last_file: buildProjectLastFile() });
  const build = buildFile();
  const project = buildApiSbomProject({ project: app.id });

  const scans = Array.from({ length: scanCount }, () =>
    buildApiSbomFile({ status: SBOM_SCAN_STATUS.COMPLETED, file: build.id, sb_project: project.id })
  );

  const spies = mockSbomModule({ project, projects: [project], projectFiles: scans });

  server.use(
    http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => HttpResponse.json(app)),
    http.get(buildAPITestURL(FileEndpoints.file('*')), () => HttpResponse.json(build))
  );

  return { app, project, scans, spies };
}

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

  it('opens the past analyses page the address names', async () => {
    const { app, project, spies } = mockPastAnalyses(1);
    const scansAddress = `${APPS}/${project.id}/scans`;

    hostIsAt(`${scansAddress}?scan_limit=25&scan_offset=0`);
    renderWithProviders(<Sbom />);

    await waitFor(() =>
      expect(document.querySelector('[data-test-sbom-app-scans-description]')).toHaveTextContent(
        akMT('sbomModule.pastSbomAnalysesDescription', { projectName: app.last_file?.name ?? '' })
      )
    );

    const { params } = spies.projectFiles.mock.calls[0][0];

    expect(params.get('limit')).toBe('25');
    expect(params.get('offset')).toBe('0');
    expect(spies.projectFiles.mock.calls[0][0].url.pathname).toContain(`/${project.id}/`);

    await waitFor(() =>
      expect(document.title).toBe(`${akMT('sbomModule.appScansPageTitle')} | ${akMT('SBOM')}`)
    );

    expect(
      screen.getByText(`${akMT('sbomModule.pastSbomAnalyses')} (${app.last_file?.name})`)
    ).toBeVisible();
  });

  it('hands past analyses to the host from the apps list', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const { project } = mockPastAnalyses();

    setHostNavigation(onNavigate);
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByRole('button', { name: akMT('actions') }));
    await user.click(await screen.findByText(akMT('sbomModule.pastSbomAnalyses')));

    expect(onNavigate).toHaveBeenCalledWith(`${APPS}/${project.id}/scans`);
    expect(window.location.pathname).toBe(APPS);
  });

  it('replaces the address when the page of past analyses changes', async () => {
    const user = userEvent.setup();
    const { project } = mockPastAnalyses(12);

    hostIsAt(`${APPS}/${project.id}/scans`);
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(rows()).toHaveLength(10));

    const pushState = vi.spyOn(window.history, 'pushState');

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(window.location.search).toContain('scan_offset=10'));

    expect(window.location.search).toContain('scan_limit=10');
    expect(window.location.pathname).toBe(`${APPS}/${project.id}/scans`);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('hands a scan opened from past analyses to the host', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const { project, scans } = mockPastAnalyses();

    setHostNavigation(onNavigate);
    hostIsAt(`${APPS}/${project.id}/scans`);
    renderWithProviders(<Sbom />);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByText(akMT('chipStatus.completed')));

    expect(onNavigate).toHaveBeenCalledWith(`${APPS}/${project.id}/scans/${scans[0].id}`);
    expect(window.location.pathname).toBe(`${APPS}/${project.id}/scans`);
  });
});
