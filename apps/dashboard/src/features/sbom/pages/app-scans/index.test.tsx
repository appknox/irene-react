import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FileEndpoints, type ApiFile } from '@irene/api/services/file';
import { ProjectEndpoints } from '@irene/api/services/project';
import { SBOM_SCAN_STATUS, SbomEndpoints, type ApiSbomFile } from '@irene/api/services/sbom';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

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
import { renderAtRoute } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

const { COMPLETED, FAILED } = SBOM_SCAN_STATUS;

const rows = () => document.querySelectorAll<HTMLElement>('[data-slot="table-row"]');

/** Finds the one element carrying a `data-test-*` attribute, with an optional value. */
const element = (name: string, value?: string) => {
  const selector = value === undefined ? `[data-test-${name}]` : `[data-test-${name}="${value}"]`;
  const found = document.querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`No element matches ${selector}`);
  }

  return found;
};

/** An app with an SBOM, the uploaded file its scans ran against, and a scan per build given. */
function buildApp(statuses: ApiSbomFile['status'][] = [COMPLETED]) {
  const lastFile = buildProjectLastFile();
  const app = buildProject({ last_file: lastFile });
  const project = buildApiSbomProject({ project: app.id });
  const builds: ApiFile[] = statuses.map(() => buildFile());

  const scans = statuses.map((status, index) =>
    buildApiSbomFile({ status, file: builds[index].id, sb_project: project.id })
  );

  return { app, lastFile, project, builds, scans };
}

/** Answers the app and each uploaded file by its id. */
function mockApp({ app, project, builds, scans }: ReturnType<typeof buildApp>) {
  const spies = mockSbomModule({ project, projectFiles: scans });

  server.use(
    http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => HttpResponse.json(app)),

    http.get(buildAPITestURL(FileEndpoints.file('*')), ({ request }) => {
      const id = new URL(request.url).pathname.split('/').filter(Boolean).at(-1);
      const build = builds.find((candidate) => String(candidate.id) === id);

      return build ? HttpResponse.json(build) : new HttpResponse(null, { status: 404 });
    })
  );

  return spies;
}

describe('SBOM past analyses', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ sbom: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('names the app in the description and the trail', async () => {
    const built = buildApp();
    const name = built.lastFile.name;

    mockApp(built);
    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() =>
      expect(element('sbom-app-scans-description')).toHaveTextContent(
        akMT('sbomModule.pastSbomAnalysesDescription', { projectName: name })
      )
    );

    expect(element('sbom-app-scans-title')).toHaveTextContent(akMT('sbomModule.pastSbomAnalyses'));
    expect(element('sbom-app-scans-package-name')).toHaveTextContent(built.app.package_name);

    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });

    expect(
      within(trail).getByRole('link', { name: akMT('sbomModule.scaBreadcrumbTitle') })
    ).toHaveAttribute('href', '/dashboard/sbom/apps');

    expect(
      within(trail).getByText(`${akMT('sbomModule.pastSbomAnalyses')} (${name})`)
    ).toBeVisible();
  });

  it('reads undefined in the trail for an app that has no uploaded file', async () => {
    const built = buildApp();

    built.app.last_file = null;

    mockApp(built);
    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() => expect(rows()).toHaveLength(1));

    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(
        `${akMT('sbomModule.pastSbomAnalyses')} (undefined)`
      )
    ).toBeVisible();
  });

  it('lists version, version code, generated date and status per scan', async () => {
    const built = buildApp([COMPLETED, FAILED]);

    mockApp(built);
    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() => expect(rows()).toHaveLength(2));

    const [first, second] = [...rows()];
    const [firstBuild, secondBuild] = built.builds;

    await waitFor(() => expect(within(first).getByText(firstBuild.version)).toBeVisible());

    expect(within(first).getByText(firstBuild.version_code)).toBeVisible();

    expect(
      within(first).getByText(formatDateTime(built.scans[0].completed_at, 'dayMonthYear'))
    ).toBeVisible();

    expect(within(first).getByText(akMT('chipStatus.completed'))).toBeVisible();

    await waitFor(() => expect(within(second).getByText(secondBuild.version)).toBeVisible());
    expect(within(second).getByText(akMT('chipStatus.failed'))).toBeVisible();
  });

  it('shows a dash for a scan that has no completion date', async () => {
    const built = buildApp([FAILED]);

    built.scans[0].completed_at = null;

    mockApp(built);
    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(element('sbom-app-scans-generated-on')).toHaveTextContent('-');
  });

  it('disables view report unless the scan is completed, and does not open the row when pressed', async () => {
    const user = userEvent.setup();
    const built = buildApp([FAILED, COMPLETED]);
    const pathname = `/dashboard/sbom/apps/${built.project.id}/scans`;

    mockApp(built);
    const { router } = await renderAtRoute(pathname);

    await waitFor(() => expect(rows()).toHaveLength(2));

    const [failed, completed] = [...rows()].map((row) =>
      within(row).getByRole('button', { name: akMT('sbomModule.viewReport') })
    );

    expect(failed).toBeDisabled();
    expect(completed).toBeEnabled();

    await user.click(completed);

    expect(await screen.findByText(akMT('sbomModule.scanReports'))).toBeVisible();
    expect(router.state.location.pathname).toBe(pathname);

    await user.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-sbom-report-drawer]')).toBeNull()
    );
  });

  it('opens scan details on row click', async () => {
    const user = userEvent.setup();
    const built = buildApp();
    const [scan] = built.scans;

    mockApp(built);
    const { router } = await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByText(akMT('chipStatus.completed')));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `/dashboard/sbom/apps/${built.project.id}/scans/${scan.id}`
      )
    );
  });

  it('writes scan_limit and scan_offset when paging', async () => {
    const user = userEvent.setup();
    const built = buildApp(Array.from({ length: 12 }, () => COMPLETED));

    const spies = mockApp(built);
    const { router } = await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() => expect(rows()).toHaveLength(10));
    await user.click(screen.getByRole('button', { name: akMT('next') }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ scan_limit: 10, scan_offset: 10 })
    );

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(spies.projectFiles.mock.calls.at(-1)?.[0].params.get('offset')).toBe('10');

    const bar = document.querySelector<HTMLElement>('[data-slot="pagination"]');

    await user.click(within(bar as HTMLElement).getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ scan_limit: 25, scan_offset: 0 })
    );

    await waitFor(() => expect(rows()).toHaveLength(12));
  });

  it('opens the page the address names, ignoring what is not a number', async () => {
    const built = buildApp(Array.from({ length: 30 }, () => COMPLETED));
    const spies = mockApp(built);

    await renderAtRoute(
      `/dashboard/sbom/apps/${built.project.id}/scans?scan_limit=25&scan_offset=abc`
    );

    await waitFor(() => expect(spies.projectFiles).toHaveBeenCalled());

    const { params } = spies.projectFiles.mock.calls[0][0];

    expect(params.get('limit')).toBe('25');
    expect(params.get('offset')).toBe('0');
  });

  it('shows the empty state when the app has no scans', async () => {
    const built = buildApp([]);

    mockApp(built);
    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    expect(await screen.findByText(akMT('sbomModule.appScanEmptyText.title'))).toBeVisible();
    expect(screen.getByText(akMT('sbomModule.appScanEmptyText.description'))).toBeVisible();
    expect(element('sbom-app-scans-empty-svg')).toBeVisible();
    expect(rows()).toHaveLength(0);
    expect(document.querySelector('[data-slot="pagination"]')).toBeNull();
  });

  it('shows the error toast when the scans are refused', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');
    const built = buildApp();

    mockApp(built);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.projectFiles('*')), () =>
        HttpResponse.json({ detail: 'Refused' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);

    await waitFor(() => expect(notify).toHaveBeenCalledExactlyOnceWith('Refused'));
    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.appScanEmptyText.title'))).toBeNull();
    expect(screen.queryByText(akMT('sbomModule.appScanEmptyText.description'))).toBeNull();
  });

  it('keeps the pages when a later one is refused, so the reader can go back', async () => {
    const user = userEvent.setup();
    const built = buildApp(Array.from({ length: 12 }, () => COMPLETED));

    vi.spyOn(akNotify, 'error').mockReturnValue('');
    mockApp(built);

    await renderAtRoute(`/dashboard/sbom/apps/${built.project.id}/scans`);
    await waitFor(() => expect(rows()).toHaveLength(10));

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.projectFiles('*')), ({ request }) =>
        new URL(request.url).searchParams.get('offset') === '10'
          ? new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
          : undefined
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(rows()).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: akMT('previous') }));
    await waitFor(() => expect(rows()).toHaveLength(10));
  });
});
