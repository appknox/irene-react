import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  buildGithubRepo,
  buildGithubRepoDetails,
  buildJiraProject,
  buildJiraRepo,
  buildSlackIntegration,
  buildSplunkIntegration,
  buildThresholdConfig,
} from '@tests/factories';

import { IntegrationEndpoints, IntegrationService } from '@irene/api/services/integration';
import { buildAPITestURL, server } from '@tests/server';

const PROJECT_ID = 42;
const ORGANIZATION_ID = 7;

/** What the server sends for a list endpoint. */
const page = <T>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** Captures the body msw received, so assertions can read what was sent. */
function recordBody(method: 'post' | 'delete', url: string, respond: () => Response) {
  const seen: { body: unknown } = { body: undefined };

  server.use(
    http[method](url, async ({ request }) => {
      seen.body = method === 'delete' ? null : await request.json();

      return respond();
    })
  );

  return seen;
}

describe('IntegrationService GitHub', () => {
  it('reads the repository a project files against', async () => {
    const repo = buildGithubRepo();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.projectGithub(PROJECT_ID)), () =>
        HttpResponse.json(repo)
      )
    );

    await expect(IntegrationService.getGithubRepo(PROJECT_ID)).resolves.toEqual(repo);
  });

  it('sends the account, the repository and the severity when saving', async () => {
    const repo = buildGithubRepo();

    const seen = recordBody(
      'post',
      buildAPITestURL(IntegrationEndpoints.projectGithub(PROJECT_ID)),
      () => HttpResponse.json(repo)
    );

    await IntegrationService.updateGithubRepo(PROJECT_ID, {
      account: repo.account,
      repo: repo.repo,
      risk_threshold: repo.risk_threshold,
    });

    expect(seen.body).toEqual({
      account: repo.account,
      repo: repo.repo,
      risk_threshold: repo.risk_threshold,
    });
  });

  it('sends no body when clearing the repository', async () => {
    const seen = recordBody(
      'delete',
      buildAPITestURL(IntegrationEndpoints.projectGithub(PROJECT_ID)),
      () => new HttpResponse(null, { status: 204 })
    );

    await IntegrationService.deleteGithubRepo(PROJECT_ID);

    expect(seen.body).toBeNull();
  });

  it('reads every repository the organization can file against', async () => {
    const details = buildGithubRepoDetails();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.organizationGithubRepos(ORGANIZATION_ID)), () =>
        HttpResponse.json(page([details]))
      )
    );

    const result = await IntegrationService.getGithubRepos(ORGANIZATION_ID);

    expect(result.items).toEqual([details]);
    expect(result.count).toBe(1);
  });
});

describe('IntegrationService Jira', () => {
  it('reads the Jira project a project files against', async () => {
    const repo = buildJiraRepo();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.projectJira(PROJECT_ID)), () =>
        HttpResponse.json(repo)
      )
    );

    await expect(IntegrationService.getJiraRepo(PROJECT_ID)).resolves.toEqual(repo);
  });

  it('sends the project key, its name and the severity when saving', async () => {
    const repo = buildJiraRepo();

    const seen = recordBody(
      'post',
      buildAPITestURL(IntegrationEndpoints.projectJira(PROJECT_ID)),
      () => HttpResponse.json(repo)
    );

    await IntegrationService.updateJiraRepo(PROJECT_ID, {
      project_key: repo.project_key,
      project_name: repo.project_name,
      risk_threshold: repo.risk_threshold,
    });

    expect(seen.body).toEqual({
      project_key: repo.project_key,
      project_name: repo.project_name,
      risk_threshold: repo.risk_threshold,
    });
  });

  it('sends no body when clearing the Jira project', async () => {
    const seen = recordBody(
      'delete',
      buildAPITestURL(IntegrationEndpoints.projectJira(PROJECT_ID)),
      () => new HttpResponse(null, { status: 204 })
    );

    await IntegrationService.deleteJiraRepo(PROJECT_ID);

    expect(seen.body).toBeNull();
  });

  it('reads every Jira project the organization can file against', async () => {
    const project = buildJiraProject();

    server.use(
      http.get(
        buildAPITestURL(IntegrationEndpoints.organizationJiraProjects(ORGANIZATION_ID)),
        () => HttpResponse.json(page([project]))
      )
    );

    const result = await IntegrationService.getJiraProjects(ORGANIZATION_ID);

    expect(result.items).toEqual([project]);
  });
});

describe('IntegrationService Slack', () => {
  it('reads the severity a project posts at', async () => {
    const config = buildThresholdConfig();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.projectSlack(PROJECT_ID)), () =>
        HttpResponse.json(config)
      )
    );

    await expect(IntegrationService.getSlackConfig(PROJECT_ID)).resolves.toEqual(config);
  });

  it('sends the severity when saving', async () => {
    const config = buildThresholdConfig();

    const seen = recordBody(
      'post',
      buildAPITestURL(IntegrationEndpoints.projectSlack(PROJECT_ID)),
      () => HttpResponse.json(config)
    );

    await IntegrationService.updateSlackConfig(PROJECT_ID, {
      risk_threshold: config.risk_threshold,
    });

    expect(seen.body).toEqual({ risk_threshold: config.risk_threshold });
  });

  it('sends no body when clearing the severity', async () => {
    const seen = recordBody(
      'delete',
      buildAPITestURL(IntegrationEndpoints.projectSlack(PROJECT_ID)),
      () => new HttpResponse(null, { status: 204 })
    );

    await IntegrationService.deleteSlackConfig(PROJECT_ID);

    expect(seen.body).toBeNull();
  });

  it('reads the organization credentials', async () => {
    const integration = buildSlackIntegration();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.organizationSlack(ORGANIZATION_ID)), () =>
        HttpResponse.json(integration)
      )
    );

    await expect(IntegrationService.getSlackIntegration(ORGANIZATION_ID)).resolves.toEqual(
      integration
    );
  });
});

describe('IntegrationService Splunk', () => {
  it('reads the severity a project posts at', async () => {
    const config = buildThresholdConfig();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.projectSplunk(PROJECT_ID)), () =>
        HttpResponse.json(config)
      )
    );

    await expect(IntegrationService.getSplunkConfig(PROJECT_ID)).resolves.toEqual(config);
  });

  it('sends the severity when saving', async () => {
    const config = buildThresholdConfig();

    const seen = recordBody(
      'post',
      buildAPITestURL(IntegrationEndpoints.projectSplunk(PROJECT_ID)),
      () => HttpResponse.json(config)
    );

    await IntegrationService.updateSplunkConfig(PROJECT_ID, {
      risk_threshold: config.risk_threshold,
    });

    expect(seen.body).toEqual({ risk_threshold: config.risk_threshold });
  });

  it('sends no body when clearing the severity', async () => {
    const seen = recordBody(
      'delete',
      buildAPITestURL(IntegrationEndpoints.projectSplunk(PROJECT_ID)),
      () => new HttpResponse(null, { status: 204 })
    );

    await IntegrationService.deleteSplunkConfig(PROJECT_ID);

    expect(seen.body).toBeNull();
  });

  it('reads the organization instance', async () => {
    const integration = buildSplunkIntegration();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.organizationSplunk(ORGANIZATION_ID)), () =>
        HttpResponse.json(integration)
      )
    );

    await expect(IntegrationService.getSplunkIntegration(ORGANIZATION_ID)).resolves.toEqual(
      integration
    );
  });
});

describe('IntegrationService ServiceNow', () => {
  it('reads the severity a project raises incidents at', async () => {
    const config = buildThresholdConfig();

    server.use(
      http.get(buildAPITestURL(IntegrationEndpoints.projectServiceNow(PROJECT_ID)), () =>
        HttpResponse.json(config)
      )
    );

    await expect(IntegrationService.getServiceNowConfig(PROJECT_ID)).resolves.toEqual(config);
  });

  it('sends the severity when saving', async () => {
    const config = buildThresholdConfig();

    const seen = recordBody(
      'post',
      buildAPITestURL(IntegrationEndpoints.projectServiceNow(PROJECT_ID)),
      () => HttpResponse.json(config)
    );

    await IntegrationService.updateServiceNowConfig(PROJECT_ID, {
      risk_threshold: config.risk_threshold,
    });

    expect(seen.body).toEqual({ risk_threshold: config.risk_threshold });
  });

  it('sends no body when clearing the severity', async () => {
    const seen = recordBody(
      'delete',
      buildAPITestURL(IntegrationEndpoints.projectServiceNow(PROJECT_ID)),
      () => new HttpResponse(null, { status: 204 })
    );

    await IntegrationService.deleteServiceNowConfig(PROJECT_ID);

    expect(seen.body).toBeNull();
  });
});
