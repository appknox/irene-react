import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { organizationStore } from '@irene/api/stores/organization';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationTeam,
  buildProject,
  buildProjectLastFile,
} from '@tests/factories';

import { ProjectListPage } from '@/features/projects/pages/project-list';
import { mockFileRisk, mockProjects, mockTeams } from '@tests/projects';
import { renderWithRouterContext } from '@tests/render';

const hook = (name: string) => document.querySelector(`[data-test-${name}]`);

const findHook = (name: string) =>
  waitFor(() => {
    const found = hook(name);

    if (found === null) {
      throw new Error(`nothing carries data-test-${name}`);
    }

    return found;
  });

/** The list of choices inside one filter's panel, which several filters offer `All` in. */
const panelFor = (label: RegExp) => screen.getByRole('radiogroup', { name: label });

const openPage = () => {
  organizationStore
    .getState()
    .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

  return renderWithRouterContext(<ProjectListPage />);
};

beforeEach(() => {
  window.localStorage.clear();
  mockFileRisk({ risk_count_critical: 1 });
});

afterEach(() => {
  window.localStorage.clear();
  organizationStore.getState().clear();
});

describe('counts the server recounts as a scan runs', () => {
  it('writes the new counts into the row rather than asking again', async () => {
    const file = buildProjectLastFile();

    mockProjects([buildProject({ last_file: file })]);
    openPage();

    expect(await screen.findByText('1')).toBeInTheDocument();

    publishWebsocketRecord('file-risk', { file: file.id, risk_count_critical: 9 });

    expect(await screen.findByText('9')).toBeInTheDocument();
  });

  it('leaves a row alone when the counts belong to another file', async () => {
    const file = buildProjectLastFile({ id: 11 });

    mockProjects([buildProject({ last_file: file })]);
    openPage();

    await screen.findByText('1');

    publishWebsocketRecord('file-risk', { file: 999, risk_count_critical: 9 });

    await waitFor(() => expect(screen.getByText('1')).toBeInTheDocument());
    expect(screen.queryByText('9')).not.toBeInTheDocument();
  });
});

describe('a project the server has just taken in', () => {
  it('reads the listing again once an upload reaches analysis', async () => {
    const asked = mockProjects([buildProject()]);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    const sentBefore = asked.length;

    publishWebsocketRecord('submission', {
      id: 1,
      status: ENUMS.SUBMISSION_STATUS.ANALYZING,
    });

    await waitFor(() => expect(asked.length).toBeGreaterThan(sentBefore));
  });

  it('leaves the listing alone for an upload that is still going', async () => {
    const asked = mockProjects([buildProject()]);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    const sentBefore = asked.length;

    publishWebsocketRecord('submission', {
      id: 1,
      status: ENUMS.SUBMISSION_STATUS.VALIDATING,
    });

    await waitFor(() => expect(asked).toHaveLength(sentBefore));
  });
});

describe('the team filter', () => {
  it('offers nothing to choose while the teams are still coming', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    mockTeams([]);

    openPage();

    await user.click(await screen.findByRole('button', { name: /team/i }));

    expect(await screen.findByText(/no results|loading/i)).toBeInTheDocument();
  });

  it('offers All only once there is a team to narrow to', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    mockTeams([buildOrganizationTeam({ name: 'Payments' })]);

    openPage();

    await user.click(await screen.findByRole('button', { name: /team/i }));
    await screen.findByText('Payments');

    expect(within(panelFor(/team/i)).getByText(akMT('all'))).toBeInTheDocument();
  });

  it('asks the server for the team the reader chose', async () => {
    const user = userEvent.setup();
    const team = buildOrganizationTeam({ name: 'Payments' });
    const asked = mockProjects([buildProject()]);

    mockTeams([team]);
    openPage();

    await user.click(await screen.findByRole('button', { name: /team/i }));
    await user.click(await screen.findByText('Payments'));

    await waitFor(() => expect(asked.at(-1)?.team).toBe(String(team.id)));
  });

  it('narrows the teams by what is searched for', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);

    const teamQueries = mockTeams([
      buildOrganizationTeam({ name: 'Payments' }),
      buildOrganizationTeam({ name: 'Retail' }),
    ]);

    openPage();

    await user.click(await screen.findByRole('button', { name: /team/i }));
    await screen.findByText('Payments');

    await user.type(await findHook('ak-filter-dropdown-search="team"'), 'Pay');

    await waitFor(() => expect(teamQueries.at(-1)?.q).toBe('Pay'));
    await waitFor(() => expect(screen.queryByText('Retail')).not.toBeInTheDocument());
  });

  it('widens the filter back out when the search is cleared', async () => {
    const user = userEvent.setup();
    const team = buildOrganizationTeam({ name: 'Payments' });
    const asked = mockProjects([buildProject()]);

    mockTeams([team]);
    openPage();

    await user.click(await screen.findByRole('button', { name: /team/i }));
    await user.click(await screen.findByText('Payments'));
    await waitFor(() => expect(asked.at(-1)?.team).toBe(String(team.id)));

    await user.click(await screen.findByRole('button', { name: /team/i }));
    await user.type(await findHook('ak-filter-dropdown-search="team"'), 'Pay');
    await user.click(await findHook('ak-filter-dropdown-search-clear="team"'));

    /*
      The listing goes back to a page it already holds, so there is no second
      request to read: what changed is the filter the trigger reads.
    */
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /team/i })).toHaveTextContent(akMT('all'))
    );
  });
});
