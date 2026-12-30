import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProjectEndpoints } from '@irene/api/services/project';
import { SBOM_SCAN_STATUS, SbomEndpoints, type ApiSbomFile } from '@irene/api/services/sbom';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildApiSbomFile,
  buildApiSbomProject,
  buildApiSbomReport,
  buildProject,
  buildProjectLastFile,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { rateLimitToasts } from '@tests/rate-limit';
import { renderAtRoute } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

const APPS = '/dashboard/sbom/apps';

const { COMPLETED, IN_PROGRESS } = SBOM_SCAN_STATUS;

/** Finds the one element carrying a `data-test-*` attribute, with an optional value. */
const element = (name: string, value?: string) => {
  const selector = value === undefined ? `[data-test-${name}]` : `[data-test-${name}="${value}"]`;
  const found = document.querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`No element matches ${selector}`);
  }

  return found;
};

const paginationBar = () => {
  const bar = document.querySelector<HTMLElement>('[data-slot="pagination"]');

  if (!bar) {
    throw new Error('No pagination bar is shown');
  }

  return bar;
};

const exists = (name: string, value?: string) =>
  document.querySelector(
    value === undefined ? `[data-test-${name}]` : `[data-test-${name}="${value}"]`
  ) !== null;

/** An app whose latest scan is embedded, as the list endpoint answers it. */
const appWithScan = (
  file: Partial<ApiSbomFile> = {},
  overrides: Parameters<typeof buildApiSbomProject>[0] = {}
) => {
  const scan = buildApiSbomFile({ status: COMPLETED, ...file });

  return buildApiSbomProject({
    latest_sb_file: scan.id,
    latest_sb_file_detail: scan,
    ...overrides,
  });
};

const neverScanned = (overrides: Parameters<typeof buildApiSbomProject>[0] = {}) =>
  buildApiSbomProject({ latest_sb_file: null, latest_sb_file_detail: null, ...overrides });

const rows = () => document.querySelectorAll<HTMLElement>('[data-slot="table-row"]');

const openMenu = async (user: ReturnType<typeof userEvent.setup>, row: HTMLElement) =>
  user.click(within(row).getByRole('button', { name: akMT('actions') }));

describe('SBOM apps list', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ sbom: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("lists each project's package name, last analysed date and scan status", async () => {
    const done = appWithScan();
    const running = appWithScan({ status: IN_PROGRESS, completed_at: null });

    mockSbomModule({ projects: [done, running] });
    await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(2));

    const [first, second] = [...rows()];

    expect(within(first).getByText(done.package_name)).toBeVisible();

    expect(
      within(first).getByText(
        formatDateTime(done.latest_sb_file_detail?.completed_at, 'dayMonthYear')
      )
    ).toBeVisible();

    expect(within(first).getByText(akMT('chipStatus.completed'))).toBeVisible();

    expect(within(second).getByText(running.package_name)).toBeVisible();
    expect(within(second).getByText(akMT('chipStatus.inProgress'))).toBeVisible();
    expect(within(second).getByText('-')).toBeVisible();
  });

  it('shows a dash and never initiated for an app with no scan, and the title and description', async () => {
    const project = neverScanned();

    mockSbomModule({ projects: [project] });
    await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));

    expect(within(rows()[0]).getByText(akMT('chipStatus.neverInitiated'))).toBeVisible();
    expect(element('sbom-apps-last-analysed-on')).toHaveTextContent('-');
    expect(element('sbom-apps-title')).toHaveTextContent(akMT('sbomModule.sbomAppTitle'));

    expect(element('sbom-apps-description')).toHaveTextContent(
      akMT('sbomModule.sbomAppDescription')
    );
  });

  it('warns on a package whose latest scan is stale', async () => {
    const user = userEvent.setup();

    mockSbomModule({
      projects: [appWithScan({ is_stale: true }), appWithScan({ is_stale: false })],
    });

    await renderAtRoute(APPS);
    await waitFor(() => expect(rows()).toHaveLength(2));

    expect(document.querySelectorAll('[data-test-sbom-apps-stale-icon]')).toHaveLength(1);

    expect(screen.getByRole('button', { name: akMT('sbomModule.staleFileTooltip') })).toBe(
      element('sbom-apps-stale-icon')
    );

    await user.hover(element('sbom-apps-stale-icon'));

    expect(
      (await screen.findAllByText(akMT('sbomModule.staleFileTooltip'))).length
    ).toBeGreaterThan(0);
  });

  it('reads the file name and platform off the app when the SBOM project has none', async () => {
    const project = appWithScan({}, { latest_file_name: null, platform: null, project: 4242 });

    const app = buildProject({
      id: 4242,
      package_name: 'com.example.fallback',
      platform: ENUMS.PLATFORM.IOS,
      last_file: buildProjectLastFile({ name: 'Fallback build' }),
    });

    mockSbomModule({ projects: [project] });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => HttpResponse.json(app))
    );

    await renderAtRoute(APPS);

    expect(await screen.findByText(app.last_file?.name ?? '')).toBeVisible();
  });

  it('opens scan details when a row with a latest file is clicked', async () => {
    const user = userEvent.setup();
    const project = appWithScan();

    /* The scan's page reads the scan and its app once the row opens it. */
    mockSbomModule({
      projects: [project],
      project,
      file: project.latest_sb_file_detail ?? undefined,
    });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () =>
        HttpResponse.json(buildProject({ last_file: null }))
      )
    );

    const { router } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByText(project.package_name));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${APPS}/${project.id}/scans/${project.latest_sb_file_detail?.id}`
      )
    );
  });

  it('shows the never-initiated modal when a row has no latest file', async () => {
    const user = userEvent.setup();
    const project = neverScanned();

    mockSbomModule({ projects: [project] });

    const { router } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]).getByText(project.package_name));

    const modal = await screen.findByRole('dialog');

    expect(within(modal).getByText(akMT('sbomModule.neverInitiated'))).toBeVisible();
    expect(within(modal).getByText(akMT('sbomModule.noScanAlertDescription'))).toBeVisible();
    expect(router.state.location.pathname).toBe(APPS);

    await user.click(element('sbom-apps-no-scan-ok'));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes the never-initiated modal with its close control', async () => {
    const user = userEvent.setup();

    mockSbomModule({ projects: [neverScanned()] });
    await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(rows()[0]);
    await user.click(await screen.findByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('disables the row menu when the project has no latest file', async () => {
    mockSbomModule({ projects: [neverScanned(), appWithScan()] });
    await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(2));

    const [none, some] = [...rows()];

    expect(within(none).getByRole('button', { name: akMT('actions') })).toBeDisabled();
    expect(within(some).getByRole('button', { name: akMT('actions') })).toBeEnabled();
  });

  it('hides "view report" in the menu unless the latest scan is completed', async () => {
    const user = userEvent.setup();

    mockSbomModule({
      projects: [appWithScan({ status: IN_PROGRESS }), appWithScan({ status: COMPLETED })],
    });

    await renderAtRoute(APPS);
    await waitFor(() => expect(rows()).toHaveLength(2));

    await openMenu(user, rows()[0]);

    expect(await screen.findByText(akMT('sbomModule.pastSbomAnalyses'))).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.viewReport'))).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(exists('sbom-apps-action-menu-item')).toBe(false));

    await openMenu(user, rows()[1]);

    expect(await screen.findByText(akMT('sbomModule.viewReport'))).toBeVisible();
  });

  it("opens the app's past analyses from the menu", async () => {
    const user = userEvent.setup();
    const project = appWithScan();
    const app = buildProject({ id: Number(project.project), last_file: buildProjectLastFile() });

    mockSbomModule({ projects: [project], project });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => HttpResponse.json(app))
    );

    const { router } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await openMenu(user, rows()[0]);

    const link = await screen.findByText(akMT('sbomModule.pastSbomAnalyses'));

    expect(link.closest('a')).toHaveAttribute('href', `${APPS}/${project.id}/scans`);

    await user.click(link);

    await waitFor(() => expect(router.state.location.pathname).toBe(`${APPS}/${project.id}/scans`));

    await waitFor(() =>
      expect(element('sbom-app-scans-description')).toHaveTextContent(
        akMT('sbomModule.pastSbomAnalysesDescription', { projectName: app.last_file?.name ?? '' })
      )
    );
  });

  it('leaves a modified click on the past analyses link to the browser', async () => {
    const user = userEvent.setup();
    const project = appWithScan();

    mockSbomModule({ projects: [project] });

    const { router } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await openMenu(user, rows()[0]);

    const link = await screen.findByRole('menuitem', { name: akMT('sbomModule.pastSbomAnalyses') });

    await user.keyboard('{Control>}');
    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);
    await user.keyboard('{/Control}');

    expect(router.state.location.pathname).toBe(APPS);
  });

  it("opens the scan report drawer for the app's latest scan", async () => {
    const user = userEvent.setup();
    const project = appWithScan();

    const app = buildProject({ id: Number(project.project) });

    mockSbomModule({ projects: [project], reports: [buildApiSbomReport()] });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail(project.project)), () =>
        HttpResponse.json(app)
      )
    );

    await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    await openMenu(user, rows()[0]);
    await user.click(await screen.findByText(akMT('sbomModule.viewReport')));

    expect(await screen.findByText(akMT('sbomModule.scanReports'))).toBeVisible();
    expect(await screen.findByText(app.package_name)).toBeVisible();

    await user.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(exists('sbom-report-drawer')).toBe(false));
  });

  it('opens the component inventory from the header button', async () => {
    const user = userEvent.setup();

    mockSbomModule({ projects: [appWithScan()] });

    const { router } = await renderAtRoute(APPS);

    await user.click(await screen.findByText(akMT('sbomModule.componentInventory.title')));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/dashboard/sbom/component-inventory')
    );
  });

  it('sends platform only when one is chosen and resets the offset', async () => {
    const user = userEvent.setup();
    const spies = mockSbomModule({ projects: [appWithScan()] });

    const { router } = await renderAtRoute(`${APPS}?app_offset=10`);

    await waitFor(() => expect(spies.projects).toHaveBeenCalled());

    expect(spies.projects.mock.calls[0][0].params.has('platform')).toBe(false);
    expect(exists('sbom-apps-clear-filter')).toBe(false);

    await user.click(element('sbom-apps-platform-select'));
    await user.click(await screen.findByRole('option', { name: akMT('ios') }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ app_platform: 1, app_offset: 0 })
    );

    await waitFor(() => {
      const lastParams = spies.projects.mock.calls.at(-1)?.[0].params;

      expect(lastParams?.get('platform')).toBe(String(ENUMS.PLATFORM.IOS));
      expect(lastParams?.get('offset')).toBe('0');
    });

    expect(element('sbom-apps-clear-filter')).toBeVisible();

    await user.click(element('sbom-apps-clear-filter'));

    await waitFor(() => expect(router.state.location.search).not.toHaveProperty('app_platform'));

    await waitFor(() =>
      expect(spies.projects.mock.calls.at(-1)?.[0].params.has('platform')).toBe(false)
    );

    expect(exists('sbom-apps-clear-filter')).toBe(false);
  });

  it.each(['123', 'true'])('searches for %s as text when the address names it', async (typed) => {
    const spies = mockSbomModule({ projects: [appWithScan()] });

    await renderAtRoute(`${APPS}?app_query=${typed}`);

    expect(await screen.findByDisplayValue(typed)).toBeVisible();

    await waitFor(() => expect(spies.projects).toHaveBeenCalled());

    expect(spies.projects.mock.calls[0][0].params.get('q')).toBe(typed);
  });

  it('opens the first page when the address names an offset that is not a number', async () => {
    const spies = mockSbomModule({ projects: [appWithScan()] });

    await renderAtRoute(`${APPS}?app_offset=garbage&app_limit=abc`);

    await waitFor(() => expect(spies.projects).toHaveBeenCalled());

    const params = spies.projects.mock.calls[0][0].params;

    expect(params.get('offset')).toBe('0');
    expect(params.get('limit')).toBe('10');
  });

  it('reads the platform filter off the address', async () => {
    mockSbomModule({ projects: [appWithScan()] });
    await renderAtRoute(`${APPS}?app_platform=${ENUMS.PLATFORM.ANDROID}`);

    expect(await screen.findByText(akMT('android'))).toBeVisible();
    expect(element('sbom-apps-clear-filter')).toBeVisible();
  });

  it('debounces search by 500 ms and resets the offset', async () => {
    const spies = mockSbomModule({ projects: Array.from({ length: 12 }, () => appWithScan()) });

    const { router } = await renderAtRoute(`${APPS}?app_offset=10`);

    await waitFor(() => expect(rows()).toHaveLength(2));

    vi.useFakeTimers();

    const typed = 'com.example';
    const before = spies.projects.mock.calls.length;

    fireEvent.change(element('sbom-apps-search-input'), { target: { value: typed } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(499);
    });

    expect(router.state.location.search).not.toHaveProperty('app_query');
    expect(spies.projects.mock.calls).toHaveLength(before);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    vi.useRealTimers();

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ app_query: typed, app_offset: 0 })
    );

    await waitFor(() => {
      const params = spies.projects.mock.calls.at(-1)?.[0].params;

      expect(params?.get('q')).toBe(typed);
      expect(params?.get('offset')).toBe('0');
    });
  });

  it('clears the search at once from its clear button', async () => {
    const user = userEvent.setup();
    const spies = mockSbomModule({ projects: [appWithScan()] });

    const { router } = await renderAtRoute(`${APPS}?app_query=abc&app_offset=10`);

    expect(await screen.findByDisplayValue('abc')).toBeVisible();

    await user.click(element('sbom-apps-search-clear'));

    expect(screen.queryByDisplayValue('abc')).not.toBeInTheDocument();

    await waitFor(() => expect(router.state.location.search).not.toHaveProperty('app_query'));

    await waitFor(() => {
      const params = spies.projects.mock.calls.at(-1)?.[0].params;

      expect(params?.get('q')).toBe('');
      expect(params?.get('offset')).toBe('0');
    });
  });

  it('follows a search the address changes by itself', async () => {
    mockSbomModule({ projects: [appWithScan()] });

    const { router } = await renderAtRoute(`${APPS}?app_query=first`);

    expect(await screen.findByDisplayValue('first')).toBeVisible();

    await act(async () => {
      await router.navigate({ to: APPS, search: { app_query: 'second' } });
    });

    expect(await screen.findByDisplayValue('second')).toBeVisible();
    expect(router.state.location.search).toMatchObject({ app_query: 'second' });
  });

  it('pages through the list and changes the page size', async () => {
    const user = userEvent.setup();
    const projects = Array.from({ length: 12 }, () => appWithScan());

    const spies = mockSbomModule({ projects });
    const { router } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(10));

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ app_limit: 10, app_offset: 10 })
    );

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(spies.projects.mock.calls.at(-1)?.[0].params.get('offset')).toBe('10');

    await user.click(within(paginationBar()).getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ app_limit: 25, app_offset: 0 })
    );

    await waitFor(() => expect(rows()).toHaveLength(12));
  });

  it('shows the empty state when there are no projects', async () => {
    mockSbomModule({ projects: [] });
    await renderAtRoute(APPS);

    expect(await screen.findByText(akMT('sbomModule.sbomAppEmptyText.title'))).toBeVisible();
    expect(screen.getByText(akMT('sbomModule.sbomAppEmptyText.description'))).toBeVisible();
    expect(exists('sbom-apps-empty-svg')).toBe(true);
    expect(rows()).toHaveLength(0);
    expect(document.querySelector('[data-slot="pagination"]')).toBeNull();
  });

  it('shows the skeleton while the list is pending', async () => {
    mockSbomModule({ projects: [appWithScan()] });
    await renderAtRoute(APPS);

    expect(element('sbom-list-state')).toHaveAttribute('aria-busy', 'true');

    await waitFor(() => expect(rows()).toHaveLength(1));

    expect(exists('sbom-list-state')).toBe(false);
  });

  it('shows the error toast when the list is refused', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');

    mockSbomModule();

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.projects()), () =>
        HttpResponse.json({ detail: 'Refused' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await renderAtRoute(APPS);

    await waitFor(() => expect(notify).toHaveBeenCalledExactlyOnceWith('Refused'));

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.sbomAppEmptyText.title'))).toBeNull();
    expect(screen.queryByText(akMT('sbomModule.sbomAppEmptyText.description'))).toBeNull();
    expect(document.querySelector('[data-slot="pagination"]')).toBeNull();
  });

  it('leaves a rate limit to the countdown, and still says the list could not be loaded', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');

    mockSbomModule();

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.projects()), () =>
        HttpResponse.json(
          { detail: 'Too many requests' },
          { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS }
        )
      )
    );

    await renderAtRoute(APPS);

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    await waitFor(() => expect(rateLimitToasts(notify).hasCountdown).toBe(true));
    expect(rateLimitToasts(notify).others).toEqual([]);
  });

  it('keeps the pages when a later one is refused, so the reader can go back', async () => {
    const user = userEvent.setup();

    vi.spyOn(akNotify, 'error').mockReturnValue('');
    mockSbomModule({ projects: Array.from({ length: 12 }, () => appWithScan()) });

    await renderAtRoute(APPS);
    await waitFor(() => expect(rows()).toHaveLength(10));

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.projects()), ({ request }) =>
        new URL(request.url).searchParams.get('offset') === '10'
          ? new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
          : undefined
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(rows()).toHaveLength(0);
    expect(paginationBar()).toBeVisible();

    await user.click(screen.getByRole('button', { name: akMT('previous') }));
    await waitFor(() => expect(rows()).toHaveLength(10));
  });

  it('falls back to the retry message when the refusal names no reason', async () => {
    const notify = vi.spyOn(akNotify, 'error').mockReturnValue('');

    mockSbomModule();

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.projects()),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await renderAtRoute(APPS);

    await waitFor(() => expect(notify).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });
});
