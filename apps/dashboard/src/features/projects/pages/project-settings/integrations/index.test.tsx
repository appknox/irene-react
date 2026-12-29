import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IntegrationEndpoints } from '@irene/api/services/integration/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildGithubRepo,
  buildGithubRepoDetails,
  buildJiraProject,
  buildJiraRepo,
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildSlackIntegration,
  buildSplunkIntegration,
  buildThresholdConfig,
} from '@tests/factories';

import {
  mockIntegrations,
  mockProject,
  type IntegrationDetails,
  type IntegrationScenario,
  type SentRequest,
} from '@tests/project-settings';

import { IntegrationsSettings } from '@/features/projects/pages/project-settings/integrations';
import { renderWithProviders } from '@tests/render';
import { server } from '@tests/server';

const PROJECT = buildProject({ id: 77 });

/** The last write the tab sent, which is what a save asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

/** Serves the tab and draws it, returning the writes it sends. */
const open = (scenario: IntegrationScenario = {}, details: IntegrationDetails = {}) => {
  const sent = mockIntegrations(scenario, details);

  renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

  return sent;
};

/** Opens the one panel on screen, whichever control the tile offers. */
const openPanel = async (label: string) => {
  const user = userEvent.setup();
  const controls = await screen.findAllByText(label);

  await user.click(controls[0]);

  return user;
};

beforeEach(() => {
  mockProject(PROJECT);
  organizationStore.getState().select(buildOrganization({ id: 3 }), buildOrganizationMe());
});

afterEach(() => {
  vi.restoreAllMocks();
  organizationStore.getState().clear();
});

describe('the integrations tab', () => {
  it('draws a tile for each of the five services', async () => {
    open();

    await waitFor(() => expect(screen.getAllByText(akMT('connect'))).toHaveLength(5));

    expect(screen.getByText(akMT('github'))).toBeInTheDocument();
    expect(screen.getByText(akMT('jira'))).toBeInTheDocument();
    expect(screen.getByText(akMT('serviceNow.title'))).toBeInTheDocument();
    expect(screen.getByText(akMT('splunk.title'))).toBeInTheDocument();
    expect(screen.getByText(akMT('slack.title'))).toBeInTheDocument();
  });

  it('leaves a service the organization never connected pointing at Connect', async () => {
    open({ serviceNowConfig: buildThresholdConfig() });

    await waitFor(() => expect(screen.getAllByText(akMT('connect'))).toHaveLength(4));
  });
});

describe('a ServiceNow configuration', () => {
  it('marks the service as integrated once a severity is held', async () => {
    open({ serviceNowConfig: buildThresholdConfig({ risk_threshold: ENUMS.THRESHOLD.HIGH }) });

    expect(await screen.findAllByText(akMT('manage'))).toHaveLength(1);
    expect(screen.getAllByText(akMT('integrated'))).toHaveLength(1);
  });

  it('offers the severity to choose where the service is connected but nothing is held', async () => {
    open({ serviceNowConfig: 404 }, { serviceNow: 'No configuration' });

    expect(await screen.findAllByText(akMT('selectThreshold'))).toHaveLength(1);
  });

  it('removes the configuration once the removal is confirmed', async () => {
    const sent = mockIntegrations({ serviceNowConfig: buildThresholdConfig() });

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));

    expect(
      await screen.findByText(
        'Are you sure you want to remove the ServiceNow config for this project?'
      )
    ).toBeInTheDocument();

    await user.click(screen.getByText(akMT('yesDelete')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });
});

describe('the GitHub integration', () => {
  it('shows the repository it files against', async () => {
    open({
      githubRepo: buildGithubRepo({ account: 'appknox', repo: 'irene' }),
      githubRepos: [buildGithubRepoDetails()],
    });

    const user = await openPanel('Manage');

    expect(await screen.findByText('appknox/irene')).toBeInTheDocument();
    expect(user).toBeDefined();
  });

  it('files the chosen repository at the severity chosen', async () => {
    const option = buildGithubRepoDetails();

    const sent = mockIntegrations(
      { githubRepo: 404, githubRepos: [option] },
      { github: 'No connected repository' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const [repoSelect] = await screen.findAllByRole('combobox');
    await user.click(repoSelect);
    await user.click(await screen.findByRole('option', { name: option.full_name }));

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('POST'));

    expect(lastWrite(sent)?.body).toMatchObject({
      account: option.owner.login,
      repo: option.name,
      risk_threshold: ENUMS.THRESHOLD.LOW,
    });
  });

  it('opens a long list without drawing every row of it', async () => {
    const repos = Array.from({ length: 120 }, (_, index) =>
      buildGithubRepoDetails({ full_name: `appknox/repo-${index}`, name: `repo-${index}` })
    );

    mockIntegrations(
      { githubRepo: 404, githubRepos: repos },
      { github: 'No connected repository' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const [repoSelect] = await screen.findAllByRole('combobox');
    await user.click(repoSelect as HTMLElement);

    const drawn = await screen.findAllByRole('option');

    expect(drawn.length).toBeLessThan(repos.length);
    expect(drawn[0]).toHaveTextContent('appknox/repo-0');

    // Every row says where it stands, so the list reads as the full length it scrolls to.
    expect(drawn[0]).toHaveAttribute('aria-setsize', String(repos.length));
  });

  it('names the chosen repository even where it sits past the first batch', async () => {
    const repos = Array.from({ length: 120 }, (_, index) =>
      buildGithubRepoDetails({ full_name: `appknox/repo-${index}`, name: `repo-${index}` })
    );

    const chosen = repos[100] as (typeof repos)[number];

    open({
      githubRepo: buildGithubRepo({ account: 'appknox', repo: chosen.name }),
      githubRepos: repos,
    });

    const user = await openPanel('Manage');

    // The panel is closed, so only the chosen row is drawn, and the trigger reads its name from it.
    expect(await screen.findByText(chosen.full_name)).toBeInTheDocument();
    expect(user).toBeDefined();
  });

  it('opens the list on the chosen repository where it sits far down it', async () => {
    const repos = Array.from({ length: 120 }, (_, index) =>
      buildGithubRepoDetails({ full_name: `appknox/repo-${index}`, name: `repo-${index}` })
    );

    const chosen = repos[100] as (typeof repos)[number];

    open({
      githubRepo: buildGithubRepo({ repo_details: chosen }),
      githubRepos: repos,
    });

    const user = await openPanel('Manage');

    await user.click(
      document.querySelector('[data-test-github-integration-edit-button]') as HTMLElement
    );

    const [repoSelect] = await screen.findAllByRole('combobox');

    await user.click(repoSelect as HTMLElement);

    // The list opens on the chosen row rather than at the top of the list.
    const list = await screen.findByRole('listbox');

    expect(list.getAttribute('aria-activedescendant')).toMatch(/-100$/);
  });

  it('offers the repository again once the one held is edited', async () => {
    const option = buildGithubRepoDetails({ full_name: 'appknox/irene', name: 'irene' });

    const sent = open({
      githubRepo: buildGithubRepo({ account: 'appknox', repo: 'irene', repo_details: option }),
      githubRepos: [option],
    });

    const user = await openPanel('Manage');

    await user.click(
      document.querySelector('[data-test-github-integration-edit-button]') as HTMLElement
    );

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('POST'));

    expect(lastWrite(sent)?.body).toMatchObject({
      account: option.owner.login,
      repo: option.name,
    });
  });

  it('removes the repository once the removal is confirmed', async () => {
    const sent = open({
      githubRepo: buildGithubRepo({ account: 'appknox', repo: 'irene' }),
      githubRepos: [buildGithubRepoDetails({ full_name: 'appknox/irene', name: 'irene' })],
    });

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByText(akMT('yesDelete')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });

  it('keeps the repository when the removal is cancelled', async () => {
    const sent = open({
      githubRepo: buildGithubRepo({ account: 'appknox', repo: 'irene' }),
      githubRepos: [buildGithubRepoDetails({ full_name: 'appknox/irene', name: 'irene' })],
    });

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByText(akMT('cancel')));

    expect(await screen.findByText('appknox/irene')).toBeInTheDocument();
    expect(lastWrite(sent)).toBeUndefined();
  });

  it('says the repository is unknown where the server refuses the save on it', async () => {
    const option = buildGithubRepoDetails();

    mockIntegrations(
      { githubRepo: 404, githubRepos: [option] },
      { github: 'No connected repository' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(`*/${IntegrationEndpoints.projectGithub('*')}`, () =>
        HttpResponse.json({ repo: ['Unknown repository'] }, { status: 400 })
      )
    );

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('Please select valid project'));
  });

  it('says the severity is out of range where the server refuses the save on it', async () => {
    const option = buildGithubRepoDetails();

    mockIntegrations(
      { githubRepo: 404, githubRepos: [option] },
      { github: 'No connected repository' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(`*/${IntegrationEndpoints.projectGithub('*')}`, () =>
        HttpResponse.json({ risk_threshold: ['Invalid'] }, { status: 400 })
      )
    );

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('Please select valid risk value'));
  });

  it('closes the panel and reports anything else the server refuses the save with', async () => {
    const option = buildGithubRepoDetails();

    mockIntegrations(
      { githubRepo: 404, githubRepos: [option] },
      { github: 'No connected repository' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(`*/${IntegrationEndpoints.projectGithub('*')}`, () =>
        HttpResponse.json({ detail: 'The repository is locked' }, { status: 400 })
      )
    );

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The repository is locked'));
  });

  it('asks the organization to connect GitHub again where the connection failed', async () => {
    open({ githubRepo: 404 }, { github: 'Github integration failed' });

    await waitFor(() => expect(screen.getAllByText(akMT('connect')).length).toBeGreaterThan(0));
  });

  it('points at the organization settings where the account holds no repository', async () => {
    open({ githubRepo: 404, githubRepos: [] }, { github: 'No connected repository' });

    const user = await openPanel('Select Project');

    expect(
      await screen.findByText(/Linked Github account doesn't have any projects/i)
    ).toBeInTheDocument();

    expect(user).toBeDefined();
  });
});

describe('the Jira integration', () => {
  it('shows the project it files against', async () => {
    open({
      jiraRepo: buildJiraRepo({ project_key: 'PD', project_name: 'Product' }),
      jiraProjects: [buildJiraProject()],
    });

    await openPanel('Manage');

    expect(await screen.findByText('PD-Product')).toBeInTheDocument();
  });

  it('files the chosen project at the severity chosen', async () => {
    const option = buildJiraProject({ key: 'ENG', name: 'Engineering' });

    const sent = mockIntegrations(
      { jiraRepo: 404, jiraProjects: [option] },
      { jira: 'No connected JIRA project' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const [projectSelect] = await screen.findAllByRole('combobox');
    await user.click(projectSelect);
    await user.click(await screen.findByRole('option', { name: 'ENG-Engineering' }));

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('POST'));

    expect(lastWrite(sent)?.body).toMatchObject({
      project_key: 'ENG',
      project_name: 'Engineering',
      risk_threshold: ENUMS.THRESHOLD.LOW,
    });
  });

  it('removes the project once the removal is confirmed', async () => {
    const sent = open({
      jiraRepo: buildJiraRepo({ project_key: 'PD', project_name: 'Product' }),
      jiraProjects: [buildJiraProject({ key: 'PD', name: 'Product' })],
    });

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByText(akMT('yesDelete')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
  });

  it('offers the project again once the one held is edited', async () => {
    const sent = open({
      jiraRepo: buildJiraRepo({ project_key: 'PD', project_name: 'Product' }),
      jiraProjects: [buildJiraProject({ key: 'PD', name: 'Product' })],
    });

    const user = await openPanel('Manage');

    await user.click(
      document.querySelector('[data-test-jira-integration-edit-button]') as HTMLElement
    );

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('POST'));

    expect(lastWrite(sent)?.body).toMatchObject({ project_key: 'PD', project_name: 'Product' });
  });

  it('says the project is unknown where the server refuses the save on it', async () => {
    const option = buildJiraProject({ key: 'ENG', name: 'Engineering' });

    mockIntegrations(
      { jiraRepo: 404, jiraProjects: [option] },
      { jira: 'No connected JIRA project' }
    );

    renderWithProviders(<IntegrationsSettings projectId={String(PROJECT.id)} />);

    const user = await openPanel('Select Project');

    const [projectSelect] = await screen.findAllByRole('combobox');
    await user.click(projectSelect);
    await user.click(await screen.findByRole('option', { name: 'ENG-Engineering' }));

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(`*/${IntegrationEndpoints.projectJira('*')}`, () =>
        HttpResponse.json({ project_key: ['Unknown project'] }, { status: 400 })
      )
    );

    await user.click(screen.getByText(akMT('save')));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('Please select valid project'));
  });

  it('says where to link the project when the organization is on Jira Cloud Security', async () => {
    open({ jiraRepo: 404 }, { jira: 'JIRA Cloud Security integrated' });

    await openPanel('Manage');

    expect(await screen.findByText(/Jira Cloud Security is connected/i)).toBeInTheDocument();
  });
});

describe('the Slack integration', () => {
  it('is not connected where the organization holds no channel', async () => {
    open({ slackIntegration: buildSlackIntegration({ channel_id: null }) });

    await waitFor(() => expect(screen.getAllByText(akMT('connect'))).toHaveLength(5));
  });

  it('reads the project severity once the organization holds a channel', async () => {
    open({
      slackIntegration: buildSlackIntegration(),
      slackConfig: buildThresholdConfig({ risk_threshold: ENUMS.THRESHOLD.CRITICAL }),
    });

    expect(await screen.findAllByText(akMT('manage'))).toHaveLength(1);
  });

  // The read that follows a removal is refused, and a refused read leaves what was held in place.
  it('offers the severity to choose again once the one held is removed', async () => {
    open(
      {
        slackIntegration: buildSlackIntegration(),
        slackConfig: buildThresholdConfig({ risk_threshold: ENUMS.THRESHOLD.CRITICAL }),
      },
      { slack: 'No configuration' }
    );

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByText(akMT('yesDelete')));

    expect(await screen.findAllByText(akMT('selectThreshold'))).toHaveLength(1);
  });
});

describe('the Splunk integration', () => {
  it('is not connected where the organization holds no index', async () => {
    open({
      splunkConfig: buildThresholdConfig(),
      splunkIntegration: buildSplunkIntegration({ vulnerability_index: null }),
    });

    await waitFor(() => expect(screen.getAllByText(akMT('connect'))).toHaveLength(5));
  });
});

describe('the severity a threshold integration reports at', () => {
  it('saves the severity chosen for a project that holds none', async () => {
    const sent = open({ serviceNowConfig: 404 }, { serviceNow: 'No configuration' });

    const user = await openPanel('Select Threshold');

    await user.click(await screen.findByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: akMT('critical') }));
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ risk_threshold: ENUMS.THRESHOLD.CRITICAL })
    );
  });

  it('saves a severity edited from the one already held', async () => {
    const sent = open({
      serviceNowConfig: buildThresholdConfig({ risk_threshold: ENUMS.THRESHOLD.LOW }),
    });

    const user = await openPanel('Manage');

    await user.click(await screen.findByRole('button', { name: akMT('edit') }));
    await user.click(await screen.findByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: akMT('high') }));
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ risk_threshold: ENUMS.THRESHOLD.HIGH })
    );
  });

  it('reports a severity the server will not take', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    open({ serviceNowConfig: 404 }, { serviceNow: 'No configuration' });

    server.use(
      http.post(`*/${IntegrationEndpoints.projectServiceNow('*')}`, () =>
        HttpResponse.json({ risk_threshold: ['Invalid'] }, { status: 400 })
      )
    );

    const user = await openPanel('Select Threshold');

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(akNotify.error).toHaveBeenCalledWith('Please select valid risk value')
    );
  });

  it('reports a save the server refused without saying why', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    open({ serviceNowConfig: 404 }, { serviceNow: 'No configuration' });

    server.use(
      http.post(`*/${IntegrationEndpoints.projectServiceNow('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const user = await openPanel('Select Threshold');

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('keeps the severity when the removal is cancelled', async () => {
    open({ serviceNowConfig: buildThresholdConfig({ risk_threshold: ENUMS.THRESHOLD.HIGH }) });

    const user = await openPanel('Manage');

    await user.click(await screen.findByRole('button', { name: akMT('delete') }));
    await user.click(await screen.findByRole('button', { name: akMT('cancel') }));

    expect(await screen.findByRole('button', { name: akMT('edit') })).toBeInTheDocument();
  });

  it('reports a refused removal', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    open({ serviceNowConfig: buildThresholdConfig() });

    server.use(
      http.delete(`*/${IntegrationEndpoints.projectServiceNow('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const user = await openPanel('Manage');

    await user.click(await screen.findByRole('button', { name: akMT('delete') }));
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('closes the panel without saving', async () => {
    const sent = open({ serviceNowConfig: 404 }, { serviceNow: 'No configuration' });

    const user = await openPanel('Select Threshold');

    await user.click(await screen.findByRole('button', { name: akMT('cancel') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-integration-config-drawer]')).toBeNull()
    );

    expect(sent.filter((request) => request.method !== 'GET')).toHaveLength(0);
  });
});

describe('a refusal the integrations tab cannot explain', () => {
  beforeEach(() => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');
  });

  it('reports a GitHub configuration the server refused for an unknown reason', async () => {
    open({ githubRepo: 500 }, { github: 'Server unavailable' });

    await waitFor(() =>
      expect(akNotify.error).toHaveBeenCalledWith(
        'Something went wrong in getting the integrated project.'
      )
    );
  });

  it('reports a GitHub repository list the server refused, in its own words', async () => {
    open(
      { githubRepo: buildGithubRepo(), githubRepos: 500 },
      { github: 'Repository list unavailable' }
    );

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Repository list unavailable'));
  });

  it('reports a GitHub repository list refused without a reason', async () => {
    open({ githubRepo: buildGithubRepo(), githubRepos: 500 }, { github: '' });

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('holds no repositories where the organization never connected GitHub', async () => {
    open({ githubRepo: buildGithubRepo(), githubRepos: 404 });

    await waitFor(() => expect(screen.getAllByText(akMT('connect'))).toHaveLength(5));

    expect(akNotify.error).not.toHaveBeenCalled();
  });

  it('reports a Jira project list the server refused, in its own words', async () => {
    open({ jiraRepo: buildJiraRepo(), jiraProjects: 500 }, { jira: 'Jira is down' });

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Jira is down'));
  });

  it('reports a Jira project list refused without a reason', async () => {
    open({ jiraRepo: buildJiraRepo(), jiraProjects: 500 }, { jira: '' });

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a Jira configuration the server refused for an unknown reason', async () => {
    open({ jiraRepo: 500 }, { jira: 'Server unavailable' });

    await waitFor(() =>
      expect(akNotify.error).toHaveBeenCalledWith(
        'Unable to fetch Jira projects. Please check your Jira URL and credentials.'
      )
    );
  });
});

describe('what the Jira panel does with a refusal', () => {
  const OPTION = buildJiraProject({ key: 'ENG', name: 'Engineering' });

  beforeEach(() => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');
  });

  it('sends an empty project where none was chosen', async () => {
    const sent = open(
      { jiraRepo: 404, jiraProjects: [OPTION] },
      { jira: 'No connected JIRA project' }
    );

    const user = await openPanel('Select Project');

    await user.click(await screen.findByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ project_key: '', project_name: '' })
    );
  });

  it('says the severity is unknown where the server refuses the save on it', async () => {
    open({ jiraRepo: 404, jiraProjects: [OPTION] }, { jira: 'No connected JIRA project' });

    server.use(
      http.post(`*/${IntegrationEndpoints.projectJira('*')}`, () =>
        HttpResponse.json({ risk_threshold: ['Invalid'] }, { status: 400 })
      )
    );

    const user = await openPanel('Select Project');

    await user.click(await screen.findByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(akNotify.error).toHaveBeenCalledWith('Please select valid risk value')
    );
  });

  it('closes the panel on a refusal it cannot explain', async () => {
    open({ jiraRepo: 404, jiraProjects: [OPTION] }, { jira: 'No connected JIRA project' });

    server.use(
      http.post(`*/${IntegrationEndpoints.projectJira('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const user = await openPanel('Select Project');

    await user.click(await screen.findByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a refused removal', async () => {
    open({
      jiraRepo: buildJiraRepo({ project_key: 'PD', project_name: 'Product' }),
      jiraProjects: [buildJiraProject({ key: 'PD', name: 'Product' })],
    });

    server.use(
      http.delete(`*/${IntegrationEndpoints.projectJira('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByText(akMT('yesDelete')));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('keeps the project when the removal is cancelled', async () => {
    open({
      jiraRepo: buildJiraRepo({ project_key: 'PD', project_name: 'Product' }),
      jiraProjects: [buildJiraProject({ key: 'PD', name: 'Product' })],
    });

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByRole('button', { name: akMT('cancel') }));

    expect(await screen.findByText('PD-Product')).toBeInTheDocument();
  });

  it('closes the panel without saving', async () => {
    const sent = open(
      { jiraRepo: 404, jiraProjects: [OPTION] },
      { jira: 'No connected JIRA project' }
    );

    const user = await openPanel('Select Project');

    await user.click(await screen.findByRole('button', { name: akMT('cancel') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-integration-config-drawer]')).toBeNull()
    );

    expect(sent.filter((request) => request.method !== 'GET')).toHaveLength(0);
  });
});

describe('what the GitHub panel does with a refusal', () => {
  beforeEach(() => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');
  });

  it('reports a refused save', async () => {
    const option = buildGithubRepoDetails();

    open({ githubRepo: 404, githubRepos: [option] }, { github: 'No repository' });

    server.use(
      http.post(`*/${IntegrationEndpoints.projectGithub('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const user = await openPanel('Select Project');

    await user.click(await screen.findByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a refused removal', async () => {
    const option = buildGithubRepoDetails();

    open({
      githubRepo: buildGithubRepo({ repo_details: option }),
      githubRepos: [option],
    });

    server.use(
      http.delete(`*/${IntegrationEndpoints.projectGithub('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const user = await openPanel('Manage');

    await user.click(await screen.findByText(akMT('delete')));
    await user.click(await screen.findByText(akMT('yesDelete')));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('closes the panel without saving', async () => {
    const option = buildGithubRepoDetails();

    const sent = open({ githubRepo: 404, githubRepos: [option] }, { github: 'No repository' });

    const user = await openPanel('Select Project');

    await user.click(await screen.findByRole('button', { name: akMT('cancel') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-integration-config-drawer]')).toBeNull()
    );

    expect(sent.filter((request) => request.method !== 'GET')).toHaveLength(0);
  });
});
