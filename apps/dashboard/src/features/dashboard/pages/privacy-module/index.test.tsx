import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FileEndpoints } from '@irene/api/services/file';
import { PrivacyEndpoints, type ApiPrivacyProject } from '@irene/api/services/privacy';
import { ProjectEndpoints } from '@irene/api/services/project';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildPrivacyProject,
  buildPrivacyRowFile,
  buildPrivacyRowProject,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const PRIVACY_MODULE = '/dashboard/privacy-module';
const LIST_URL = buildAPITestURL(PrivacyEndpoints.projects());

const rows = () => document.querySelectorAll('[data-slot="table-row"]');
const searchBox = () => screen.getByPlaceholderText(akMT('searchQuery'));

/**
 * Answers the list with the given rows, and the project and file each row names.
 *
 * @param privacyProjects - The rows the list answers with.
 * @param count - The total across every page. Defaults to what was given.
 * @returns The query string the list was asked for, filled in once the request lands.
 */
function mockAppList(privacyProjects: ApiPrivacyProject[], count = privacyProjects.length) {
  const seen: { params: URLSearchParams } = { params: new URLSearchParams() };

  server.use(
    http.get(LIST_URL, ({ request }) => {
      seen.params = new URL(request.url).searchParams;

      return HttpResponse.json({
        count,
        next: count > privacyProjects.length ? '/next' : null,
        previous: null,
        results: privacyProjects,
      });
    }),

    ...privacyProjects.map((privacyProject) =>
      http.get(buildAPITestURL(ProjectEndpoints.detail(privacyProject.project)), () =>
        HttpResponse.json(
          buildPrivacyRowProject({
            id: privacyProject.project,
            package_name: `com.appknox.app${privacyProject.project}`,
          })
        )
      )
    ),

    ...privacyProjects.map((privacyProject) =>
      http.get(buildAPITestURL(FileEndpoints.detail(privacyProject.latest_file)), () =>
        HttpResponse.json(
          buildPrivacyRowFile({
            id: privacyProject.latest_file,
            name: `App ${privacyProject.latest_file}`,
          })
        )
      )
    )
  );

  return seen;
}

const openPrivacyModule = () => renderAtRoute(PRIVACY_MODULE);

describe('PrivacyAppListPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('names the page and what it is for', async () => {
    mockAppList([]);

    await openPrivacyModule();

    expect(await screen.findByText(akMT('privacyModule.description'))).toBeInTheDocument();
  });

  it('draws one row per app the server answers with', async () => {
    mockAppList([buildPrivacyProject(), buildPrivacyProject(), buildPrivacyProject()]);

    await openPrivacyModule();

    await waitFor(() => expect(rows()).toHaveLength(3));
  });

  it('names each app by its file and its package by its project', async () => {
    mockAppList([buildPrivacyProject({ project: 11, latest_file: 22 })]);

    await openPrivacyModule();

    expect(await screen.findByText('App 22')).toBeInTheDocument();
    expect(screen.getByText('com.appknox.app11')).toBeInTheDocument();
  });

  it('reads a completed scan as completed', async () => {
    mockAppList([
      buildPrivacyProject({
        latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
      }),
    ]);

    await openPrivacyModule();

    expect(await screen.findByText(akMT('chipStatus.completed'))).toBeInTheDocument();
  });

  it('marks an app whose findings have changed since it was last read', async () => {
    mockAppList([buildPrivacyProject({ highlight: true })]);

    await openPrivacyModule();

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-unread-mark="unread"]')).toBeInTheDocument()
    );
  });

  it('asks for the first page at the default size', async () => {
    const seen = mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();

    await waitFor(() => expect(seen.params.get('limit')).toBe('10'));
    expect(seen.params.get('offset')).toBe('0');
  });

  it('asks the server for the package name once the typing stops', async () => {
    const seen = mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();
    await userEvent.type(searchBox(), 'appknox');

    await waitFor(() => expect(seen.params.get('package_name')).toBe('appknox'), {
      timeout: 2000,
    });
  });

  it('asks for no package name while nothing is searched for', async () => {
    const seen = mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();

    await waitFor(() => expect(seen.params.has('limit')).toBe(true));
    expect(seen.params.has('package_name')).toBe(false);
  });

  it('says there is nothing to show before anything has been scanned', async () => {
    mockAppList([]);

    await openPrivacyModule();

    expect(await screen.findByText(akMT('privacyModule.appListEmptyHeader'))).toBeInTheDocument();
  });

  it('says a search found nothing rather than that nothing is scanned', async () => {
    const seen = mockAppList([]);

    await openPrivacyModule();
    await userEvent.type(searchBox(), 'nothing-matches-this');

    await waitFor(() => expect(seen.params.get('package_name')).toBe('nothing-matches-this'), {
      timeout: 2000,
    });

    expect(await screen.findByText(akMT('noResultsFound'))).toBeInTheDocument();
  });

  it('pages through a list longer than one page', async () => {
    const seen = mockAppList([buildPrivacyProject()], 25);

    await openPrivacyModule();

    expect(await screen.findByText(/1-10 of 25/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(seen.params.get('offset')).toBe('10'));
  });

  it('clears the search when the clear control is pressed', async () => {
    mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();
    await userEvent.type(searchBox(), 'appknox');

    const clear = await screen.findByLabelText(akMT('clear'));
    await userEvent.click(clear);

    expect(searchBox()).toHaveValue('');
  });

  it('names what the filter filters, alongside what it is set to', async () => {
    mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();

    const filter = screen.getByRole('combobox', { name: akMT('platform') });

    expect(filter).toHaveTextContent(new RegExp(`${akMT('platform')} -\\s*${akMT('all')}`));
  });

  it('marks each row with the colour its platform is known by', async () => {
    mockAppList([buildPrivacyProject({ project: 11 })]);

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail(11)), () =>
        HttpResponse.json(buildPrivacyRowProject({ id: 11, platform: ENUMS.PLATFORM.ANDROID }))
      )
    );

    await openPrivacyModule();

    await waitFor(() =>
      expect(document.querySelector('[data-slot="platform-icon"]')).toHaveClass('text-android')
    );
  });

  it('asks the server for one platform when the list is filtered to it', async () => {
    const seen = mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();

    await waitFor(() => expect(rows()).toHaveLength(1));

    await userEvent.click(screen.getByRole('combobox', { name: akMT('platform') }));
    await userEvent.click(await screen.findByRole('option', { name: akMT('android') }));

    await waitFor(() => expect(seen.params.get('platform')).toBe(String(ENUMS.PLATFORM.ANDROID)));
  });

  it('drops the platform filter when it is cleared', async () => {
    const seen = mockAppList([buildPrivacyProject()]);

    await openPrivacyModule();

    await waitFor(() => expect(rows()).toHaveLength(1));

    await userEvent.click(screen.getByRole('combobox', { name: akMT('platform') }));
    await userEvent.click(await screen.findByRole('option', { name: akMT('android') }));

    await waitFor(() => expect(seen.params.has('platform')).toBe(true));

    await userEvent.click(screen.getByRole('button', { name: akMT('clearFilter') }));

    expect(screen.getByRole('combobox', { name: akMT('platform') })).toHaveTextContent(akMT('all'));
    expect(screen.queryByRole('button', { name: akMT('clearFilter') })).toBeNull();
  });

  it('returns to the first page when the page size changes', async () => {
    const seen = mockAppList([buildPrivacyProject()], 60);

    await openPrivacyModule();
    await screen.findByText(/1-10 of 60/);

    await userEvent.click(screen.getByRole('button', { name: akMT('next') }));
    await waitFor(() => expect(seen.params.get('offset')).toBe('10'));

    await userEvent.click(screen.getByRole('combobox', { name: akMT('recordPerPage') }));
    await userEvent.click(await screen.findByRole('option', { name: '25' }));

    await waitFor(() => expect(seen.params.get('limit')).toBe('25'));
    expect(seen.params.get('offset')).toBe('0');
  });

  it('goes back a page without running past the first', async () => {
    const seen = mockAppList([buildPrivacyProject()], 60);

    await openPrivacyModule();
    await screen.findByText(/1-10 of 60/);

    await userEvent.click(screen.getByRole('button', { name: akMT('next') }));
    await waitFor(() => expect(seen.params.get('offset')).toBe('10'));

    await userEvent.click(screen.getByRole('button', { name: akMT('previous') }));

    expect(await screen.findByText(/1-10 of 60/)).toBeInTheDocument();
  });

  it('reads a state it has no name for as in progress', async () => {
    mockAppList([buildPrivacyProject({ latest_file_privacy_analysis_status: 99 })]);

    await openPrivacyModule();

    expect(await screen.findByText(akMT('chipStatus.inProgress'))).toBeInTheDocument();
  });

  it('shows nothing in place of a scan date it cannot read', async () => {
    mockAppList([buildPrivacyProject({ last_scanned_on: 'not-a-date' })]);

    await openPrivacyModule();

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-last-scanned-on]')).toHaveTextContent('')
    );
  });

  it('leaves the pagination out when there is nothing to page through', async () => {
    mockAppList([]);

    await openPrivacyModule();

    await waitFor(() =>
      expect(screen.getByText(akMT('privacyModule.appListEmptyHeader'))).toBeInTheDocument()
    );

    expect(document.querySelector('[data-test-ak-pagination]')).toBeNull();
  });

  it('opens on the page of the list the address names', async () => {
    const seen = mockAppList([buildPrivacyProject()], 40);

    await renderAtRoute(
      `${PRIVACY_MODULE}?app_limit=25&app_offset=25&app_query=bank&app_platform=${ENUMS.PLATFORM.IOS}`
    );

    await waitFor(() => expect(seen.params.get('offset')).toBe('25'));

    expect(seen.params.get('limit')).toBe('25');
    expect(seen.params.get('package_name')).toBe('bank');
    expect(seen.params.get('platform')).toBe(String(ENUMS.PLATFORM.IOS));

    expect(searchBox()).toHaveValue('bank');
  });

  it('writes the platform the reader filtered to into the address', async () => {
    mockAppList([buildPrivacyProject()]);

    const { router } = await openPrivacyModule();

    await userEvent.click(await screen.findByRole('combobox', { name: akMT('platform') }));

    await userEvent.click(await screen.findByRole('option', { name: akMT('android') }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        app_platform: ENUMS.PLATFORM.ANDROID,
      })
    );

    /* The first page is where a filter puts the reader, which the address says by omission. */
    expect(router.state.location.search).not.toHaveProperty('app_offset');
  });

  it('writes the page the reader turned to into the address', async () => {
    mockAppList([buildPrivacyProject()], 40);

    const { router } = await openPrivacyModule();

    await userEvent.click(await screen.findByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(router.state.location.search).toMatchObject({ app_offset: 10 }));
  });

  it('writes the search into the address once the typing stops', async () => {
    mockAppList([buildPrivacyProject()]);

    const { router } = await openPrivacyModule();

    await userEvent.type(searchBox(), 'bank');

    await waitFor(() => expect(router.state.location.search).toMatchObject({ app_query: 'bank' }), {
      timeout: 2000,
    });
  });

  it('keeps the search in the address when the page size changes', async () => {
    mockAppList([buildPrivacyProject()], 60);

    const { router } = await openPrivacyModule();

    await userEvent.type(searchBox(), 'bank');

    await waitFor(() => expect(router.state.location.search).toMatchObject({ app_query: 'bank' }), {
      timeout: 2000,
    });

    await userEvent.click(await screen.findByRole('combobox', { name: akMT('recordPerPage') }));

    await userEvent.click(await screen.findByRole('option', { name: '25' }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ app_limit: 25, app_query: 'bank' })
    );
  });

  it('keeps the search when the platform filter is cleared', async () => {
    const seen = mockAppList([buildPrivacyProject()]);

    const { router } = await renderAtRoute(
      `${PRIVACY_MODULE}?app_query=bank&app_platform=${ENUMS.PLATFORM.IOS}&app_offset=10`
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('clearFilter') }));

    await waitFor(() => expect(router.state.location.search).toMatchObject({ app_query: 'bank' }));

    /* A cleared filter leaves the address rather than sitting in it at its default. */
    expect(router.state.location.search).not.toHaveProperty('app_platform');
    expect(router.state.location.search).not.toHaveProperty('app_offset');

    await waitFor(() => expect(seen.params.get('platform')).toBeNull());

    expect(seen.params.get('package_name')).toBe('bank');
  });
});
