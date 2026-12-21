import { http, HttpResponse, type DefaultBodyType, type StrictRequest } from 'msw';

import { FileEndpoints } from '@irene/api/services/file/endpoints';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project/endpoints';
import type { ApiOrganizationTeam } from '@irene/api/services/organization';
import type { ApiProject } from '@irene/api/services/project';

import { buildFileExploitability, buildFileRisk, buildProjectListResponse } from '@tests/factories';
import { server } from '@tests/server';

/** The query a request carried, so a test can assert what the listing asked for. */
export type RequestParams = Record<string, string>;

const paramsOf = (request: StrictRequest<DefaultBodyType>): RequestParams =>
  Object.fromEntries(new URL(request.url).searchParams);

/**
 * Answers the project list with these projects, and records what was asked for.
 *
 * @param projects - The projects to return, in the order the listing shows them.
 * @param count - The total the server reports, which is the page length unless paging is tested.
 * @returns The queries the listing sent, newest last.
 */
export function mockProjects(projects: ApiProject[], count = projects.length) {
  const asked: RequestParams[] = [];

  server.use(
    http.get(`*/${ProjectEndpoints.list()}`, ({ request }) => {
      asked.push(paramsOf(request));

      return HttpResponse.json(buildProjectListResponse(projects, { count }));
    })
  );

  return asked;
}

/**
 * Answers the project list with a failure.
 *
 * @param status - The status to refuse with.
 */
export function mockProjectsFailure(status = 500) {
  server.use(http.get(`*/${ProjectEndpoints.list()}`, () => new HttpResponse(null, { status })));
}

/**
 * Answers the teams endpoint, filtering by `q` as the server does.
 *
 * @param teams - Every team the organization holds.
 * @returns The queries the team filter sent, newest last.
 */
export function mockTeams(teams: ApiOrganizationTeam[]) {
  const asked: RequestParams[] = [];

  server.use(
    http.get(`*/${OrganizationEndpoints.teams('*')}`, ({ request }) => {
      const params = paramsOf(request);

      asked.push(params);

      const matching = params.q
        ? teams.filter((team) => team.name.toLowerCase().includes(params.q.toLowerCase()))
        : teams;

      return HttpResponse.json({
        count: matching.length,
        next: null,
        previous: null,
        results: matching,
      });
    })
  );

  return asked;
}

/**
 * Answers every file's finding counts with the same figures.
 *
 * @param risk - The counts to report, zero in every severity unless overridden.
 */
export function mockFileRisk(risk: Partial<ReturnType<typeof buildFileRisk>> = {}) {
  server.use(
    http.get(`*/${FileEndpoints.risk('*')}`, () => HttpResponse.json(buildFileRisk(risk)))
  );
}

/**
 * Answers every file's KnoxIQ grading with these counts.
 *
 * @param exploitability - What to report, zero at every likelihood unless given.
 */
export function mockFileExploitability(
  exploitability: Partial<ReturnType<typeof buildFileExploitability>> = {}
) {
  server.use(
    http.get(`*/${FileEndpoints.exploitability('*')}`, () =>
      HttpResponse.json(buildFileExploitability(exploitability))
    )
  );
}

/** Answers every file's KnoxIQ grading with a failure, which a graded file can meet. */
export function mockFileExploitabilityFailure(status: number) {
  server.use(
    http.get(`*/${FileEndpoints.exploitability('*')}`, () =>
      HttpResponse.json({ detail: 'Nothing graded' }, { status })
    )
  );
}
