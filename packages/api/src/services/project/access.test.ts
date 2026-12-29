import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import { ProjectEndpoints, ProjectService } from '@irene/api/services/project';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildProjectCollaborator, buildProjectTeam } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';
import { buildDrfPage } from '@tests/utils';

const ORGANIZATION_ID = 7;
const PROJECT_ID = 101;
const TEAM_ID = 55;
const COLLABORATOR_ID = 88;

const teamsUrl = buildAPITestURL(ProjectEndpoints.teams(ORGANIZATION_ID, PROJECT_ID));

const collaboratorsUrl = buildAPITestURL(
  ProjectEndpoints.collaborators(ORGANIZATION_ID, PROJECT_ID)
);

const teamProjectUrl = buildAPITestURL(
  ProjectEndpoints.teamProject(ORGANIZATION_ID, TEAM_ID, PROJECT_ID)
);

const collaboratorUrl = buildAPITestURL(
  ProjectEndpoints.collaborator(ORGANIZATION_ID, PROJECT_ID, COLLABORATOR_ID)
);

/** Captures the query string msw received, so assertions can read the params. */
function interceptList(url: string, respond: () => Response) {
  const seen: { params: URLSearchParams } = { params: new URLSearchParams() };

  server.use(
    http.get(url, ({ request }) => {
      seen.params = new URL(request.url).searchParams;

      return respond();
    })
  );

  return seen;
}

/** Captures the body msw received, so assertions can read what was sent. */
function recordBody(method: 'put' | 'delete', url: string, respond: () => Response) {
  const seen: { body: unknown } = { body: undefined };

  server.use(
    http[method](url, async ({ request }) => {
      seen.body = method === 'delete' ? null : await request.json();

      return respond();
    })
  );

  return seen;
}

describe('ProjectService.getProjectTeams', () => {
  it('returns the teams on the page and the total count', async () => {
    const team = buildProjectTeam();

    interceptList(teamsUrl, () => HttpResponse.json(buildDrfPage([team], { count: 9 })));

    const page = await ProjectService.getProjectTeams(ORGANIZATION_ID, PROJECT_ID, { limit: 10 });

    expect(page.items).toEqual([team]);
    expect(page.count).toBe(9);
  });

  it('sends the page size and offset', async () => {
    const seen = interceptList(teamsUrl, () => HttpResponse.json(buildDrfPage([])));

    await ProjectService.getProjectTeams(ORGANIZATION_ID, PROJECT_ID, { limit: 25, offset: 50 });

    expect(seen.params.get('limit')).toBe('25');
    expect(seen.params.get('offset')).toBe('50');
  });

  it('rejects with the status when access may not be read', async () => {
    server.use(
      http.get(teamsUrl, () => new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN }))
    );

    await expect(
      ProjectService.getProjectTeams(ORGANIZATION_ID, PROJECT_ID, { limit: 10 })
    ).rejects.toSatisfy(
      (error: unknown) => getApiErrorStatus(error) === HTTP_STATUS_CODES.FORBIDDEN
    );
  });
});

describe('ProjectService team access', () => {
  it('puts the write flag on the team to project path', async () => {
    const seen = recordBody('put', teamProjectUrl, () => HttpResponse.json({ write: true }));

    await ProjectService.updateProjectTeamAccess(ORGANIZATION_ID, TEAM_ID, PROJECT_ID, true);

    expect(seen.body).toEqual({ write: true });
  });

  it('deletes the team to project path to withdraw access', async () => {
    const seen = recordBody(
      'delete',
      teamProjectUrl,
      () => new HttpResponse(null, { status: 204 })
    );

    await ProjectService.removeProjectTeam(ORGANIZATION_ID, TEAM_ID, PROJECT_ID);

    expect(seen.body).toBeNull();
  });
});

describe('ProjectService.getProjectCollaborators', () => {
  it('returns the collaborators on the page and the total count', async () => {
    const collaborator = buildProjectCollaborator();

    interceptList(collaboratorsUrl, () =>
      HttpResponse.json(buildDrfPage([collaborator], { count: 3 }))
    );

    const page = await ProjectService.getProjectCollaborators(ORGANIZATION_ID, PROJECT_ID, {
      limit: 10,
    });

    expect(page.items).toEqual([collaborator]);
    expect(page.count).toBe(3);
  });
});

describe('ProjectService collaborator access', () => {
  it('adds a collaborator with read access only', async () => {
    const seen = recordBody('put', collaboratorUrl, () => HttpResponse.json({ write: false }));

    await ProjectService.addProjectCollaborator(ORGANIZATION_ID, PROJECT_ID, COLLABORATOR_ID);

    expect(seen.body).toEqual({ write: false });
  });

  it('puts the write flag when access changes', async () => {
    const seen = recordBody('put', collaboratorUrl, () => HttpResponse.json({ write: true }));

    await ProjectService.updateProjectCollaboratorAccess(
      ORGANIZATION_ID,
      PROJECT_ID,
      COLLABORATOR_ID,
      true
    );

    expect(seen.body).toEqual({ write: true });
  });

  it('deletes the collaboration to withdraw access', async () => {
    const seen = recordBody(
      'delete',
      collaboratorUrl,
      () => new HttpResponse(null, { status: 204 })
    );

    await ProjectService.removeProjectCollaborator(ORGANIZATION_ID, PROJECT_ID, COLLABORATOR_ID);

    expect(seen.body).toBeNull();
  });
});
