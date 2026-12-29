import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfileEndpoints } from '@irene/api/services/profile/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildApiScanOptions,
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationTeam,
  buildProject,
  buildProjectCollaborator,
  buildProjectTeam,
  buildProxySettings,
} from '@tests/factories';

import {
  mockAddableAccess,
  mockProfileSettings,
  mockProject,
  mockProjectAccess,
  type SentRequest,
} from '@tests/project-settings';

import { GeneralSettings } from '@/features/projects/pages/project-settings/general';
import { renderWithProviders } from '@tests/render';
import { server } from '@tests/server';

const PROJECT = buildProject({ id: 77, active_profile_id: 9 });

/** The last write the screen sent. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

beforeEach(() => {
  mockProject(PROJECT);

  organizationStore.getState().select(buildOrganization(), buildOrganizationMe({ is_admin: true }));
});

afterEach(() => {
  vi.restoreAllMocks();
  organizationStore.getState().clear();
});

describe('the proxy block when the server refuses', () => {
  it('reports the refusal rather than showing the proxy as saved', async () => {
    const reported = vi.spyOn(akNotify, 'error');

    mockProfileSettings({ proxy: buildProxySettings({ host: 'proxy.test', port: '8080' }) });
    mockProjectAccess();

    server.use(
      http.put(
        `*/${ProfileEndpoints.proxySettings('*')}`,
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByDisplayValue('proxy.test');
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(reported).toHaveBeenCalled());
  });

  it('turns the proxy on through the save endpoint', async () => {
    const sent = mockProfileSettings({
      proxy: buildProxySettings({ host: 'proxy.test', port: '8080', enabled: false }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('switch', { name: akMT('proxyEnable') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({
        host: 'proxy.test',
        port: '8080',
        enabled: true,
      })
    );
  });
});

describe('the URL filter block', () => {
  it('refuses an empty filter without asking the server', async () => {
    const reported = vi.spyOn(akNotify, 'error');
    const sent = mockProfileSettings();

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByLabelText(akMT('templates.enterAPIEndpoint'));
    await userEvent.click(screen.getByRole('button', { name: /Add Filter/i }));

    expect(reported).toHaveBeenCalledWith('Enter host name');
    expect(sent).toHaveLength(0);
  });

  it('refuses a host it already holds', async () => {
    const reported = vi.spyOn(akNotify, 'error');

    const sent = mockProfileSettings({
      options: buildApiScanOptions({ ds_api_capture_filters: ['api.one.test'] }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('api.one.test');
    await userEvent.type(screen.getByLabelText(akMT('templates.enterAPIEndpoint')), 'api.one.test');
    await userEvent.click(screen.getByRole('button', { name: /Add Filter/i }));

    expect(reported).toHaveBeenCalledWith('URL already exists');
    expect(sent).toHaveLength(0);
  });

  it('sends the remaining hosts when one is removed', async () => {
    const sent = mockProfileSettings({
      options: buildApiScanOptions({ ds_api_capture_filters: ['api.one.test', 'api.two.test'] }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('api.one.test');

    await userEvent.click(screen.getAllByRole('button', { name: akMT('delete') })[0]);

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('yes') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ ds_api_capture_filters: ['api.two.test'] })
    );
  });
});

describe('the access tables when the server refuses', () => {
  it('reports a refused team access change', async () => {
    const reported = vi.spyOn(akNotify, 'error');

    mockProfileSettings();
    mockProjectAccess({ teams: [buildProjectTeam({ name: 'Platform' })] });

    server.use(
      http.put(
        `*/${ProjectEndpoints.teamProject('*', '*', '*')}`,
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));
    await userEvent.click(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]);

    await waitFor(() => expect(reported).toHaveBeenCalled());
  });

  it('withdraws a collaborator once the confirmation is accepted', async () => {
    const collaborator = buildProjectCollaborator({ username: 'ada' });

    mockProfileSettings();

    const sent = mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');
    await userEvent.click(screen.getAllByRole('button', { name: akMT('delete') })[0]);

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('ok') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });

  it('withholds the collaborator access column from a member', async () => {
    organizationStore
      .getState()
      .select(buildOrganization(), buildOrganizationMe({ is_admin: false }));

    mockProfileSettings();
    mockProjectAccess({ collaborators: [buildProjectCollaborator({ username: 'ada' })] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    expect(screen.queryByRole('checkbox', { name: akMT('editAccess') })).not.toBeInTheDocument();
  });
});

describe('the drawer search', () => {
  it('widens the list again when the search is cleared', async () => {
    mockProfileSettings();
    mockProjectAccess();

    const asked = mockAddableAccess({ teams: [buildOrganizationTeam({ name: 'Platform' })] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    await within(drawer).findByText(akMT('platform'));
    await userEvent.type(within(drawer).getByLabelText(akMT('searchTeam')), 'plat');

    await waitFor(() => expect(asked.at(-1)?.q).toBe('plat'), { timeout: 2000 });

    await userEvent.click(within(drawer).getByRole('button', { name: akMT('clear') }));

    expect(within(drawer).getByLabelText(akMT('searchTeam'))).toHaveValue('');
    expect(await within(drawer).findByText(akMT('platform'))).toBeInTheDocument();
  });
});
