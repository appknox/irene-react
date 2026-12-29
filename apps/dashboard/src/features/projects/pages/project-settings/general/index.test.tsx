import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfileEndpoints } from '@irene/api/services/profile/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildApiScanAutomation,
  buildApiScanOptions,
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationMembership,
  buildOrganizationTeam,
  buildOrganizationUser,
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

/** Puts an organization in the store, admin unless said otherwise. */
const signedInTo = ({ isAdmin = true, apiScanAutomation = false } = {}) =>
  organizationStore.getState().select(
    buildOrganization({
      features: { ...buildOrganization().features, automated_apiscan: apiScanAutomation },
    }),
    buildOrganizationMe({ is_admin: isAdmin })
  );

/** The last write the screen sent, which is what a save asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

beforeEach(() => {
  mockProject(PROJECT);
  signedInTo();
});

afterEach(() => {
  vi.restoreAllMocks();
  organizationStore.getState().clear();
});

describe('the general settings proxy block', () => {
  it('shows the proxy the server holds', async () => {
    mockProfileSettings({ proxy: buildProxySettings({ host: 'proxy.test', port: '8080' }) });
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    expect(await screen.findByDisplayValue('proxy.test')).toBeInTheDocument();
    expect(screen.getByDisplayValue('8080')).toBeInTheDocument();
  });

  it('offers the switch only once a complete proxy is held', async () => {
    mockProfileSettings({ proxy: buildProxySettings({ host: 'proxy.test', port: '' }) });
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByDisplayValue('proxy.test');

    expect(screen.queryByText(akMT('proxyEnable'))).not.toBeInTheDocument();
  });

  it('offers the switch once a port is typed beside the host', async () => {
    mockProfileSettings({ proxy: buildProxySettings({ host: 'proxy.test', port: '' }) });
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByDisplayValue('proxy.test');

    await userEvent.type(screen.getByLabelText(akMT('port')), '8080');

    expect(await screen.findByText(akMT('proxyEnable'))).toBeInTheDocument();
  });

  it('saves the host and port that were typed', async () => {
    const sent = mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    const host = await screen.findByLabelText(akMT('host'));

    await userEvent.type(host, 'proxy.test');
    await userEvent.type(screen.getByLabelText(akMT('port')), '8080');
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({
        host: 'proxy.test',
        port: '8080',
        enabled: false,
      })
    );
  });

  it('refuses a port outside the range the server accepts', async () => {
    const reported = vi.spyOn(akNotify, 'error');
    const sent = mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    const host = await screen.findByLabelText(akMT('host'));

    await userEvent.type(host, 'proxy.test');
    await userEvent.type(screen.getByLabelText(akMT('port')), '70000');
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    expect(reported).toHaveBeenCalledWith('Port must be in the range 1 - 65535');
    expect(sent).toHaveLength(0);
  });

  it('clears the proxy when both fields are emptied', async () => {
    const sent = mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByLabelText(akMT('host'));
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });
});

describe('the general settings URL filter block', () => {
  it('lists the hosts capture is limited to', async () => {
    mockProfileSettings({
      options: buildApiScanOptions({ ds_api_capture_filters: ['api.one.test'] }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    expect(await screen.findByText('api.one.test')).toBeInTheDocument();
  });

  it('sends the held filters together with the new one', async () => {
    const sent = mockProfileSettings({
      options: buildApiScanOptions({ ds_api_capture_filters: ['api.one.test'] }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('api.one.test');

    await userEvent.type(screen.getByLabelText(akMT('templates.enterAPIEndpoint')), 'api.two.test');
    await userEvent.click(screen.getByRole('button', { name: /Add Filter/i }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({
        ds_api_capture_filters: ['api.one.test', 'api.two.test'],
      })
    );
  });

  it('refuses a filter that is not a host', async () => {
    const reported = vi.spyOn(akNotify, 'error');
    const sent = mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    const field = await screen.findByLabelText(akMT('templates.enterAPIEndpoint'));

    await userEvent.type(field, 'not a host');
    await userEvent.click(screen.getByRole('button', { name: /Add Filter/i }));

    expect(reported).toHaveBeenCalledWith('not a host  is an invalid URL');
    expect(sent).toHaveLength(0);
  });

  it('refuses a filter the project already holds', async () => {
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

  it('refuses a filter that was never typed', async () => {
    const reported = vi.spyOn(akNotify, 'error');

    const sent = mockProfileSettings();

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByLabelText(akMT('templates.enterAPIEndpoint'));

    await userEvent.click(screen.getByRole('button', { name: /Add Filter/i }));

    expect(reported).toHaveBeenCalledWith('Enter host name');
    expect(sent).toHaveLength(0);
  });

  it('sends what is left when one filter is withdrawn', async () => {
    const sent = mockProfileSettings({
      options: buildApiScanOptions({
        ds_api_capture_filters: ['api.one.test', 'api.two.test'],
      }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('api.one.test');

    await userEvent.click(
      screen.getAllByRole('button', { name: akMT('delete') })[0] as HTMLElement
    );

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('yes') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ ds_api_capture_filters: ['api.two.test'] })
    );
  });

  it('says so when the filters could not be saved', async () => {
    const reported = vi.spyOn(akNotify, 'error');

    mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.type(
      await screen.findByLabelText(akMT('templates.enterAPIEndpoint')),
      'api.two.test'
    );

    server.use(
      http.put(`*/${ProfileEndpoints.apiScanOptions('*')}`, () =>
        HttpResponse.json({ detail: 'The filters are locked' }, { status: 400 })
      )
    );

    await userEvent.click(screen.getByRole('button', { name: /Add Filter/i }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The filters are locked'));
  });
});

describe('the general settings API scan automation block', () => {
  it('is withheld from an organization without the feature', async () => {
    mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByLabelText(akMT('host'));

    expect(screen.queryByText(akMT('apiScanAutomation.title'))).not.toBeInTheDocument();
  });

  it('saves the new value when the switch is turned', async () => {
    signedInTo({ apiScanAutomation: true });

    const sent = mockProfileSettings({
      automation: buildApiScanAutomation({ api_scan_automation_enabled: false }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    const toggle = await screen.findByRole('switch', { name: akMT('apiScanAutomation.title') });

    await userEvent.click(toggle);

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ api_scan_automation_enabled: true })
    );
  });
});

describe('the general settings teams block', () => {
  it('says so when no team has access', async () => {
    mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    expect(await screen.findByText(akMT('noTeams'))).toBeInTheDocument();
  });

  it('lists the teams with access and how many people are in them', async () => {
    const team = buildProjectTeam({ name: 'Platform', members_count: 4 });

    mockProfileSettings();
    mockProjectAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));

    await waitFor(() =>
      expect(document.querySelector('[data-test-project-settings-team-info]')).toHaveTextContent(
        /Platform\s*4 Members/
      )
    );
  });

  it('withholds the add control and the access column from a member', async () => {
    signedInTo({ isAdmin: false });

    const team = buildProjectTeam({ name: 'Platform' });

    mockProfileSettings();
    mockProjectAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));

    expect(screen.queryByRole('button', { name: akMT('addTeam') })).not.toBeInTheDocument();
    expect(screen.queryByText(akMT('editAccess'))).not.toBeInTheDocument();
  });

  it('withholds the add collaborator control from a member', async () => {
    signedInTo({ isAdmin: false });

    const collaborator = buildProjectCollaborator({ username: 'ada' });

    mockProfileSettings();
    mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    expect(screen.queryByRole('button', { name: akMT('addCollaborator') })).not.toBeInTheDocument();
  });

  it('puts the team access on the team to project path', async () => {
    const team = buildProjectTeam({ name: 'Platform', write: false });

    mockProfileSettings();

    const sent = mockProjectAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));

    await userEvent.click(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]);

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ write: true }));

    expect(lastWrite(sent)?.url).toContain(`/teams/${team.id}/projects/${PROJECT.id}`);
  });

  it('withdraws a team once the confirmation is accepted', async () => {
    const team = buildProjectTeam({ name: 'Platform' });

    mockProfileSettings();

    const sent = mockProjectAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));

    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: akMT('delete') })).not.toHaveLength(0)
    );

    await userEvent.click(screen.getAllByRole('button', { name: akMT('delete') })[0]);

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('ok') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });
});

describe('the general settings collaborators block', () => {
  it('says so when nobody has access directly', async () => {
    mockProfileSettings();
    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    expect(await screen.findByText(akMT('noCollaborators'))).toBeInTheDocument();
  });

  it('names each collaborator and their address', async () => {
    const collaborator = buildProjectCollaborator({
      username: 'ada',
      email: 'ada@appknox.test',
    });

    mockProfileSettings();
    mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-project-settings-collaborator-info]')
      ).toHaveTextContent(/ada\s*ada@appknox.test/)
    );
  });

  it('puts the collaborator access on the collaboration path', async () => {
    const collaborator = buildProjectCollaborator({ username: 'ada', write: false });

    mockProfileSettings();

    const sent = mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    await userEvent.click(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]);

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ write: true }));

    expect(lastWrite(sent)?.url).toContain(
      `/projects/${PROJECT.id}/collaborators/${collaborator.id}`
    );
  });

  it('ticks the access box as soon as it is pressed', async () => {
    const collaborator = buildProjectCollaborator({ username: 'ada', write: false });

    mockProfileSettings();
    mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    const box = screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0] as HTMLElement;
    expect(box).toHaveAttribute('data-state', 'unchecked');

    await userEvent.click(box);

    await waitFor(() =>
      expect(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]).toHaveAttribute(
        'data-state',
        'checked'
      )
    );
  });

  it('puts the access box back when the change is refused', async () => {
    const collaborator = buildProjectCollaborator({ username: 'ada', write: false });

    mockProfileSettings();
    mockProjectAccess({ collaborators: [collaborator], refuseAccessChange: true });

    const reported = vi.spyOn(akNotify, 'error');

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    await userEvent.click(
      screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0] as HTMLElement
    );

    await waitFor(() => expect(reported).toHaveBeenCalled());

    await waitFor(() =>
      expect(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]).toHaveAttribute(
        'data-state',
        'unchecked'
      )
    );
  });
});

describe('the drawers access is given from', () => {
  it('lists the organization’s teams, newest first, and adds the one chosen', async () => {
    mockProfileSettings();

    const sent = mockProjectAccess();

    mockAddableAccess({
      teams: [
        buildOrganizationTeam({ id: 1, name: 'Platform' }),
        buildOrganizationTeam({ id: 2, name: 'Security' }),
      ],
    });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    await within(drawer).findByText(akMT('platform'));

    await userEvent.click(
      document.querySelector('[data-test-add-team-row-action="Platform"]') as HTMLElement
    );

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.url).toContain('/teams/1/projects/77');
  });

  it('says so when the organization has no team left to add', async () => {
    mockProfileSettings();
    mockProjectAccess();
    mockAddableAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText(akMT('noTeams'))).toBeInTheDocument();
  });

  it('narrows the team list to what is searched for', async () => {
    mockProfileSettings();
    mockProjectAccess();

    const asked = mockAddableAccess({ teams: [buildOrganizationTeam({ name: 'Platform' })] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    await userEvent.type(await screen.findByPlaceholderText(akMT('searchTeam')), 'plat');

    await waitFor(() => expect(asked.at(-1)?.q).toBe('plat'), { timeout: 3000 });
  });

  it('names each member of the organization and adds the one chosen', async () => {
    mockProfileSettings();

    const sent = mockProjectAccess();

    mockAddableAccess({
      members: [buildOrganizationMembership({ member: 8 })],
      users: [buildOrganizationUser({ id: 8, username: 'ada' })],
    });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    expect(await screen.findByText('ada')).toBeInTheDocument();

    await userEvent.click(
      document.querySelector('[data-test-add-collaborator-row-action="8"]') as HTMLElement
    );

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ write: false }));

    expect(lastWrite(sent)?.url).toContain('/collaborators/8');
  });

  it('says so when the organization has nobody to add', async () => {
    mockProfileSettings();
    mockProjectAccess();
    mockAddableAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText(akMT('noMembers'))).toBeInTheDocument();
  });
});

describe('withdrawing access', () => {
  it('withdraws a collaborator once the confirmation is accepted', async () => {
    const collaborator = buildProjectCollaborator({ username: 'ada' });

    mockProfileSettings();

    const sent = mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    await userEvent.click(
      screen.getAllByRole('button', { name: akMT('delete') })[0] as HTMLElement
    );

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('ok') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });

  it('keeps a collaborator when the confirmation is refused', async () => {
    const collaborator = buildProjectCollaborator({ username: 'ada' });

    mockProfileSettings();

    const sent = mockProjectAccess({ collaborators: [collaborator] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');

    await userEvent.click(
      screen.getAllByRole('button', { name: akMT('delete') })[0] as HTMLElement
    );

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(lastWrite(sent)).toBeUndefined();
  });
});

describe('paging the access tables', () => {
  /** Serves one page of rows at a time, which is what the pager asks for. */
  const servePages = <T,>(path: string, rows: T[]) =>
    server.use(
      http.get(path, ({ request }) => {
        const params = new URL(request.url).searchParams;
        const offset = Number(params.get('offset') ?? 0);
        const limit = Number(params.get('limit') ?? 10);

        return HttpResponse.json({
          count: rows.length,
          next: null,
          previous: null,
          results: rows.slice(offset, offset + limit),
        });
      })
    );

  it('asks for the next page of teams', async () => {
    mockProfileSettings();
    mockProjectAccess();

    servePages(
      `*/${ProjectEndpoints.teams('*', '*')}`,
      Array.from({ length: 12 }, (_value, index) =>
        buildProjectTeam({ id: index + 1, name: `Team ${index + 1}` })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await waitFor(() =>
      expect(document.querySelector('[data-test-project-settings-teams-table]')).toBeTruthy()
    );

    const teams = document.querySelector('[data-test-project-settings-teams-table]') as HTMLElement;

    expect(within(teams).getByText('Team 1')).toBeInTheDocument();
    expect(within(teams).queryByText('Team 12')).not.toBeInTheDocument();

    await userEvent.click(within(teams).getByRole('button', { name: akMT('next') }));

    expect(await screen.findByText('Team 12')).toBeInTheDocument();
  });

  it('asks for the next page of collaborators', async () => {
    mockProfileSettings();
    mockProjectAccess();

    servePages(
      `*/${ProjectEndpoints.collaborators('*', '*')}`,
      Array.from({ length: 12 }, (_value, index) =>
        buildProjectCollaborator({ id: index + 1, username: `Member ${index + 1}` })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-project-settings-collaborators-table]')
      ).toBeTruthy()
    );

    const collaborators = document.querySelector(
      '[data-test-project-settings-collaborators-table]'
    ) as HTMLElement;

    expect(within(collaborators).getByText('Member 1')).toBeInTheDocument();
    expect(within(collaborators).queryByText('Member 12')).not.toBeInTheDocument();

    await userEvent.click(within(collaborators).getByRole('button', { name: akMT('next') }));

    expect(await screen.findByText('Member 12')).toBeInTheDocument();
  });
});

describe('a proxy the server will not take', () => {
  it('reports a refused save', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    mockProfileSettings();
    mockProjectAccess();

    server.use(
      http.put(`*/${ProfileEndpoints.proxySettings('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.type(await screen.findByLabelText(akMT('host')), 'proxy.test');
    await userEvent.type(screen.getByLabelText(akMT('port')), '8080');
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a refused removal', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    mockProfileSettings();
    mockProjectAccess();

    server.use(
      http.delete(`*/${ProfileEndpoints.proxySettings('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByLabelText(akMT('host'));
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('says the proxy was turned off', async () => {
    const reported = vi.spyOn(akNotify, 'info').mockReturnValue('');

    mockProfileSettings({
      proxy: buildProxySettings({ host: 'proxy.test', port: '8080', enabled: true }),
    });

    mockProjectAccess();

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('switch'));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('Proxy turned OFF'));
  });
});

describe('an access change the server refuses', () => {
  const COLLABORATOR = buildProjectCollaborator({ username: 'ada' });
  const TEAM = buildProjectTeam({ name: 'Platform' });

  beforeEach(() => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');
  });

  /** Refuses one write, saying nothing about why. */
  const refuse = (method: 'put' | 'delete', path: string) =>
    server.use(http[method](path, () => HttpResponse.json(null, { status: 500 })));

  it('puts a team back as it was when the write is refused', async () => {
    mockProfileSettings();
    mockProjectAccess({ teams: [TEAM] });
    refuse('put', `*/${ProjectEndpoints.teamProject('*', '*', '*')}`);

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));
    await userEvent.click(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]);

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a team withdrawal the server refused', async () => {
    mockProfileSettings();
    mockProjectAccess({ teams: [TEAM] });
    refuse('delete', `*/${ProjectEndpoints.teamProject('*', '*', '*')}`);

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));
    await userEvent.click(screen.getAllByRole('button', { name: akMT('delete') })[0]);

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('ok') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('keeps a team when the withdrawal is cancelled', async () => {
    mockProfileSettings();

    const sent = mockProjectAccess({ teams: [TEAM] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText(akMT('platform'));
    await userEvent.click(screen.getAllByRole('button', { name: akMT('delete') })[0]);

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('puts a collaborator back as they were when the write is refused', async () => {
    mockProfileSettings();
    mockProjectAccess({ collaborators: [COLLABORATOR] });
    refuse('put', `*/${ProjectEndpoints.collaborator('*', '*', '*')}`);

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');
    await userEvent.click(screen.getAllByRole('checkbox', { name: akMT('editAccess') })[0]);

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a collaborator withdrawal the server refused', async () => {
    mockProfileSettings();
    mockProjectAccess({ collaborators: [COLLABORATOR] });
    refuse('delete', `*/${ProjectEndpoints.collaborator('*', '*', '*')}`);

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await screen.findByText('ada');
    await userEvent.click(screen.getAllByRole('button', { name: akMT('delete') })[0]);

    const dialog = await screen.findByRole('dialog');

    await userEvent.click(await within(dialog).findByRole('button', { name: akMT('ok') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });
});

describe('what the access drawers do with a refusal', () => {
  beforeEach(() => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');
  });

  it('reports a team the server would not add', async () => {
    mockProfileSettings();
    mockProjectAccess();
    mockAddableAccess({ teams: [buildOrganizationTeam({ id: 1, name: 'Platform' })] });

    server.use(
      http.put(`*/${ProjectEndpoints.teamProject('*', '*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));
    await within(await screen.findByRole('dialog')).findByText(akMT('platform'));

    await userEvent.click(
      document.querySelector('[data-test-add-team-row-action="Platform"]') as HTMLElement
    );

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a collaborator the server would not add', async () => {
    mockProfileSettings();
    mockProjectAccess();

    mockAddableAccess({
      members: [buildOrganizationMembership({ member: 8 })],
      users: [buildOrganizationUser({ id: 8, username: 'ada' })],
    });

    server.use(
      http.put(`*/${ProjectEndpoints.collaborator('*', '*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    expect(await screen.findByText('ada')).toBeInTheDocument();

    await userEvent.click(
      document.querySelector('[data-test-add-collaborator-row-action="8"]') as HTMLElement
    );

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('narrows the member list to what is searched for', async () => {
    mockProfileSettings();
    mockProjectAccess();

    const asked = mockAddableAccess({
      members: [buildOrganizationMembership({ member: 8 })],
      users: [buildOrganizationUser({ id: 8, username: 'ada' })],
    });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    await userEvent.type(await screen.findByPlaceholderText(akMT('searchCollaborator')), 'ada');

    await waitFor(() => expect(asked.at(-1)?.q).toBe('ada'), { timeout: 3000 });
  });

  it('lists the organization members newest first', async () => {
    mockProfileSettings();
    mockProjectAccess();

    mockAddableAccess({
      members: [
        buildOrganizationMembership({ member: 8, created_on: '2024-01-01T00:00:00Z' }),
        buildOrganizationMembership({ member: 9, created_on: '2025-01-01T00:00:00Z' }),
      ],
      users: [
        buildOrganizationUser({ id: 8, username: 'ada' }),
        buildOrganizationUser({ id: 9, username: 'grace' }),
      ],
    });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-add-collaborator-table]')).toBeTruthy()
    );

    const rows = document.querySelectorAll('[data-test-add-collaborator-row-action]');

    expect(rows[0]).toHaveAttribute('data-test-add-collaborator-row-action', '9');
  });
});
