import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationMembership,
  buildOrganizationTeam,
  buildOrganizationUser,
  buildProject,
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

const PROJECT = buildProject({ id: 77, active_profile_id: 9 });

/** The last write the screen sent, which is what an add asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

beforeEach(() => {
  mockProject(PROJECT);
  mockProfileSettings();

  organizationStore.getState().select(buildOrganization(), buildOrganizationMe({ is_admin: true }));
});

afterEach(() => organizationStore.getState().clear());

describe('the add team drawer', () => {
  it('lists the teams the project may still be given to', async () => {
    const team = buildOrganizationTeam({ name: 'Platform' });

    mockProjectAccess();
    mockAddableAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText(akMT('platform'))).toBeInTheDocument();
  });

  it('says so when every team already has access', async () => {
    mockProjectAccess();
    mockAddableAccess({ teams: [] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText(akMT('noTeams'))).toBeInTheDocument();
  });

  it('gives the team read access on the team to project path', async () => {
    const team = buildOrganizationTeam({ name: 'Platform' });

    const sent = mockProjectAccess();
    mockAddableAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    await within(drawer).findByText(akMT('platform'));
    await userEvent.click(within(drawer).getByRole('button', { name: akMT('addTeam') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ write: false }));

    expect(lastWrite(sent)?.url).toContain(`/teams/${team.id}/projects/${PROJECT.id}`);
  });

  it('narrows the list by what is searched for', async () => {
    const team = buildOrganizationTeam({ name: 'Platform' });

    mockProjectAccess();

    const asked = mockAddableAccess({ teams: [team] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addTeam') }));

    const drawer = await screen.findByRole('dialog');

    await within(drawer).findByText(akMT('platform'));

    await userEvent.type(within(drawer).getByLabelText(akMT('searchTeam')), 'plat');

    await waitFor(() => expect(asked.at(-1)?.q).toBe('plat'), { timeout: 2000 });
  });
});

describe('the add collaborator drawer', () => {
  it('names each member through the account the membership points at', async () => {
    const user = buildOrganizationUser({ username: 'ada' });
    const membership = buildOrganizationMembership({ member: user.id });

    mockProjectAccess();
    mockAddableAccess({ members: [membership], users: [user] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText('ada')).toBeInTheDocument();
  });

  it('says so when the organization has nobody in it', async () => {
    mockProjectAccess();
    mockAddableAccess({ members: [] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText(akMT('noMembers'))).toBeInTheDocument();
  });

  it('gives the account read access on the collaboration path', async () => {
    const user = buildOrganizationUser({ username: 'ada' });
    const membership = buildOrganizationMembership({ member: user.id });

    const sent = mockProjectAccess();
    mockAddableAccess({ members: [membership], users: [user] });

    renderWithProviders(<GeneralSettings projectId={String(PROJECT.id)} />);

    await userEvent.click(await screen.findByRole('button', { name: akMT('addCollaborator') }));

    const drawer = await screen.findByRole('dialog');

    await within(drawer).findByText('ada');
    await userEvent.click(within(drawer).getByRole('button', { name: akMT('addCollaborator') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ write: false }));

    expect(lastWrite(sent)?.url).toContain(`/projects/${PROJECT.id}/collaborators/${user.id}`);
  });
});
