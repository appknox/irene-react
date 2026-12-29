import { http, HttpResponse } from 'msw';

import { DastAutomationEndpoints } from '@irene/api/services/dast-automation/endpoints';
import { IntegrationEndpoints } from '@irene/api/services/integration/endpoints';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { ProfileEndpoints } from '@irene/api/services/profile/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project/endpoints';
import { VulnerabilityEndpoints } from '@irene/api/services/vulnerability/endpoints';
import { vulnerabilityStore } from '@irene/api/stores/vulnerability';
import type { ApiVulnerability } from '@irene/api/services/vulnerability';

import type {
  ApiAvailableAutomatedDevice,
  ApiDsAutomatedDevicePreference,
  ApiDsAutomationPreference,
  ApiScanParameter,
  ApiScanParameterGroup,
  ApiScanWindowPreference,
  ApiScenario,
  ApiScenarioDetail,
  ApiScenarioRole,
} from '@irene/api/services/dast-automation';

import type {
  ApiGithubRepo,
  ApiGithubRepoDetails,
  ApiJiraProject,
  ApiJiraRepo,
  ApiSlackIntegration,
  ApiSplunkIntegration,
  ApiThresholdConfig,
} from '@irene/api/services/integration';

import type {
  ApiOrganizationMembership,
  ApiOrganizationTeam,
  ApiOrganizationUser,
} from '@irene/api/services/organization';

import type {
  ApiProfile,
  ApiProxySettings,
  ApiScanAutomationPreference,
  ApiScanOptions,
  ApiVaNotifEmail,
  ApiVulnerabilityPreference,
} from '@irene/api/services/profile';

import type {
  ApiProject,
  ApiProjectCollaborator,
  ApiProjectTeam,
} from '@irene/api/services/project';

import {
  buildApiScanAutomation,
  buildApiScanOptions,
  buildAutomationPreference,
  buildDevicePreference,
  buildProfile,
  buildProxySettings,
  buildScanWindowPreference,
  buildVulnerabilityListResponse,
} from '@tests/factories';

import { server } from '@tests/server';

/** What the server sends for a list endpoint. */
const page = <T>(results: T[], count = results.length) => ({
  count,
  next: null,
  previous: null,
  results,
});

/** One request the screen sent, so a test can assert on the body it carried. */
export interface SentRequest {
  method: string;
  url: string;
  body: unknown;
}

/** The body a write carried, read as the form fields or the JSON it was sent as. */
const bodyOf = async (request: Request) => {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(await request.text()));
  }

  return request.json();
};

/** Records one write, so a test can assert on the path and body it carried. */
const recordInto = (sent: SentRequest[]) => async (request: Request) => {
  sent.push({
    method: request.method,
    url: request.url,
    body: request.method === 'DELETE' ? null : await bodyOf(request),
  });
};

/** Records a write, then answers with no content, which is how a removal answers. */
const acceptAndRecord =
  (record: (request: Request) => Promise<void>) => async (request: Request) => {
    await record(request.clone());

    return new HttpResponse(null, { status: 204 });
  };

/** Records a write, then echoes the body back, which is how a save answers. */
const echoAndRecord = (record: (request: Request) => Promise<void>) => async (request: Request) => {
  const clone = request.clone();
  await record(clone);

  return HttpResponse.json(await bodyOf(request));
};

/**
 * Answers the project detail endpoint with this project.
 *
 * @param project - The project the settings are of.
 */
export function mockProject(project: ApiProject) {
  server.use(
    http.get(`*/${ProjectEndpoints.detail(project.id)}`, () => HttpResponse.json(project))
  );
}

/**
 * Answers every profile-scoped setting the general tab reads.
 *
 * @param settings.proxy - The proxy, cleared unless given.
 * @param settings.options - The capture filters, none unless given.
 * @param settings.automation - The automation preference, off unless given.
 * @returns The writes the screen sent, newest last.
 */
export function mockProfileSettings({
  proxy = buildProxySettings(),
  options = buildApiScanOptions(),
  automation = buildApiScanAutomation(),
}: {
  proxy?: ApiProxySettings;
  options?: ApiScanOptions;
  automation?: ApiScanAutomationPreference;
} = {}) {
  const sent: SentRequest[] = [];

  const record = recordInto(sent);

  server.use(
    http.get(`*/${ProfileEndpoints.proxySettings('*')}`, () => HttpResponse.json(proxy)),

    http.put(`*/${ProfileEndpoints.proxySettings('*')}`, async ({ request }) => {
      await record(request.clone());

      return HttpResponse.json(proxy);
    }),

    http.delete(`*/${ProfileEndpoints.proxySettings('*')}`, async ({ request }) => {
      await record(request.clone());

      return new HttpResponse(null, { status: 204 });
    }),

    http.get(`*/${ProfileEndpoints.apiScanOptions('*')}`, () => HttpResponse.json(options)),

    http.put(`*/${ProfileEndpoints.apiScanOptions('*')}`, async ({ request }) => {
      const clone = request.clone();
      await record(clone);

      return HttpResponse.json(await request.json());
    }),

    http.get(`*/${ProfileEndpoints.apiScanAutomation('*')}`, () => HttpResponse.json(automation)),

    http.put(`*/${ProfileEndpoints.apiScanAutomation('*')}`, async ({ request }) => {
      const clone = request.clone();
      await record(clone);

      return HttpResponse.json(await request.json());
    })
  );

  return sent;
}

/**
 * Reads the id a path carries after one of its segments.
 *
 * @param url - The address the change was sent to.
 * @param segment - The segment the id follows.
 * @returns The id, or NaN where the segment is last.
 */
function idAfter(url: string, segment: string) {
  const parts = new URL(url).pathname.split('/');

  return Number(parts[parts.indexOf(segment) + 1]);
}

/**
 * Answers the project's team and collaborator lists.
 *
 * An accepted access change is written into the lists this answers from, so a
 * screen that reads them again sees what it asked for, as a server would.
 *
 * @param access.teams - The teams with access, none unless given.
 * @param access.collaborators - The people with access, none unless given.
 * @param access.refuseAccessChange - Whether an access change is refused.
 * @returns The writes the screen sent, newest last.
 */
export function mockProjectAccess({
  teams = [],
  collaborators = [],
  refuseAccessChange = false,
}: {
  teams?: ApiProjectTeam[];
  collaborators?: ApiProjectCollaborator[];
  refuseAccessChange?: boolean;
} = {}) {
  const sent: SentRequest[] = [];
  const record = recordInto(sent);
  const stored = { teams: [...teams], collaborators: [...collaborators] };

  const writeAccess = async (
    request: Request,
    rows: Array<{ id: number; write: boolean }>,
    id: number
  ) => {
    await record(request.clone());

    if (refuseAccessChange) {
      return HttpResponse.json({ detail: 'Not allowed' }, { status: 403 });
    }

    const { write } = (await request.json()) as { write: boolean };
    const row = rows.find((candidate) => candidate.id === id);

    if (row) {
      row.write = write;
    }

    return HttpResponse.json({ write });
  };

  server.use(
    http.get(`*/${ProjectEndpoints.teams('*', '*')}`, () => HttpResponse.json(page(stored.teams))),

    http.get(`*/${ProjectEndpoints.collaborators('*', '*')}`, () =>
      HttpResponse.json(page(stored.collaborators))
    ),

    http.put(`*/${ProjectEndpoints.teamProject('*', '*', '*')}`, ({ request }) =>
      writeAccess(request, stored.teams, idAfter(request.url, 'teams'))
    ),

    http.delete(`*/${ProjectEndpoints.teamProject('*', '*', '*')}`, async ({ request }) => {
      await record(request.clone());

      return new HttpResponse(null, { status: 204 });
    }),

    http.put(`*/${ProjectEndpoints.collaborator('*', '*', '*')}`, ({ request }) =>
      writeAccess(request, stored.collaborators, idAfter(request.url, 'collaborators'))
    ),

    http.delete(`*/${ProjectEndpoints.collaborator('*', '*', '*')}`, async ({ request }) => {
      await record(request.clone());

      return new HttpResponse(null, { status: 204 });
    })
  );

  return sent;
}

/**
 * Answers the lists the two drawers pick from.
 *
 * @param addable.teams - The teams still addable to the project.
 * @param addable.members - The organization's members.
 * @param addable.users - The accounts those members name.
 * @returns The queries the drawers sent, newest last.
 */
export function mockAddableAccess({
  teams = [],
  members = [],
  users = [],
}: {
  teams?: ApiOrganizationTeam[];
  members?: ApiOrganizationMembership[];
  users?: ApiOrganizationUser[];
} = {}) {
  const asked: Record<string, string>[] = [];

  const record = (request: Request) =>
    asked.push(Object.fromEntries(new URL(request.url).searchParams));

  server.use(
    http.get(`*/${OrganizationEndpoints.teams('*')}`, ({ request }) => {
      record(request);

      return HttpResponse.json(page(teams));
    }),

    http.get(`*/${OrganizationEndpoints.members('*')}`, ({ request }) => {
      record(request);

      return HttpResponse.json(page(members));
    }),

    http.get(`*/${OrganizationEndpoints.user('*', '*')}`, ({ request }) => {
      const wanted = new URL(request.url).pathname.split('/').pop();

      return HttpResponse.json(users.find((user) => String(user.id) === wanted) ?? users[0]);
    })
  );

  return asked;
}

/**
 * Answers everything the analysis tab reads, and records what it writes.
 *
 * @param settings.profile - The profile, with every regulation inherited unless given.
 * @param settings.emails - The addresses told when a scan finishes, none unless given.
 * @param settings.preferences - The overridden severities, none unless given.
 * @param settings.catalogue - The vulnerabilities those overrides name, none unless given.
 * @returns The writes the tab sent, newest last.
 */
export function mockAnalysisSettings({
  profile = buildProfile(),
  emails = [],
  preferences = [],
  catalogue = [],
}: {
  profile?: ApiProfile;
  emails?: ApiVaNotifEmail[];
  preferences?: ApiVulnerabilityPreference[];
  catalogue?: ApiVulnerability[];
} = {}) {
  const sent: SentRequest[] = [];
  const record = recordInto(sent);
  const write = acceptAndRecord(record);

  // The catalogue settles once a session, so the vulnerability list reads it from the store.
  vulnerabilityStore.getState().load(catalogue);

  server.use(
    http.get(`*/${VulnerabilityEndpoints.list()}`, () =>
      HttpResponse.json(buildVulnerabilityListResponse(catalogue))
    ),

    http.put(`*/${ProfileEndpoints.unknownAnalysisStatus('*')}`, ({ request }) => write(request)),
    http.put(`*/${ProfileEndpoints.knoxiqAutomatedTrigger('*')}`, ({ request }) => write(request)),
    http.put(`*/${ProfileEndpoints.reportPreference('*')}`, ({ request }) => write(request)),
    http.put(`*/${ProfileEndpoints.showPreference('*', '*')}`, ({ request }) => write(request)),
    http.delete(`*/${ProfileEndpoints.showPreference('*', '*')}`, ({ request }) => write(request)),

    http.get(`*/${ProfileEndpoints.vaNotifEmails('*')}`, () => HttpResponse.json(page(emails))),

    http.post(`*/${ProfileEndpoints.vaNotifEmails('*')}`, async ({ request }) => {
      await record(request.clone());

      return HttpResponse.json(await request.json());
    }),

    http.delete(`*/${ProfileEndpoints.vaNotifEmail('*', '*')}`, ({ request }) => write(request)),

    http.get(`*/${ProfileEndpoints.vulnerabilityPreferences('*')}`, () =>
      HttpResponse.json(page(preferences))
    ),

    http.put(`*/${ProfileEndpoints.vulnerabilityPreference('*', '*')}`, ({ request }) =>
      echoAndRecord(record)(request)
    ),

    /* Last: its path is a prefix of every other profile path, so it would answer them all. */
    http.get(`*/${ProfileEndpoints.detail('*')}`, () => HttpResponse.json(profile))
  );

  return sent;
}

/** What each integration holds for one project, and what the organization connected. */
export interface IntegrationScenario {
  githubRepo?: ApiGithubRepo | number;
  githubRepos?: ApiGithubRepoDetails[] | number;
  jiraRepo?: ApiJiraRepo | number;
  jiraProjects?: ApiJiraProject[] | number;
  slackConfig?: ApiThresholdConfig | number;
  slackIntegration?: ApiSlackIntegration | number;
  splunkConfig?: ApiThresholdConfig | number;
  splunkIntegration?: ApiSplunkIntegration | number;
  serviceNowConfig?: ApiThresholdConfig | number;
}

/** The sentence the server sends with a refusal, which each integration reads its state from. */
export interface IntegrationDetails {
  github?: string;
  jira?: string;
  slack?: string;
  splunk?: string;
  serviceNow?: string;
}

/** What each integration says when the organization never connected it. */
const NOT_INTEGRATED_DETAILS: Required<IntegrationDetails> = {
  github: 'Github not integrated',
  jira: 'JIRA not integrated',
  slack: 'Slack not integrated',
  splunk: 'Splunk not integrated',
  serviceNow: 'Servicenow not integrated',
};

/** A refusal with the sentence the integration tells its states apart by. */
const refuse = (status: number, detail?: string) =>
  HttpResponse.json(detail === undefined ? {} : { detail }, { status });

/**
 * Answers one value, or refuses with the status a number names.
 *
 * @param value - What the server holds, or the status it refuses with.
 * @param detail - The sentence that comes with the refusal.
 * @returns The response.
 */
const answerOr = <T extends object>(value: T | number, detail?: string) =>
  typeof value === 'number' ? refuse(value, detail) : HttpResponse.json(value);

/**
 * Serves every integration the project's integrations tab reads.
 *
 * A number in place of a value is the status the server refuses that read with,
 * which is how a missing connection and a withheld one are told apart.
 *
 * @param scenario - What each integration holds, or how it refuses.
 * @param details - The sentence each integration refuses with.
 * @returns The writes the screen sent.
 */
export function mockIntegrations(
  scenario: IntegrationScenario = {},
  details: IntegrationDetails = {}
) {
  const sent: SentRequest[] = [];
  const record = recordInto(sent);

  /* Nothing connected unless a test says otherwise, which is how every tile starts. */
  const reason = { ...NOT_INTEGRATED_DETAILS, ...details };

  const {
    githubRepo = 404,
    githubRepos = [],
    jiraRepo = 404,
    jiraProjects = [],
    slackConfig = 404,
    slackIntegration = 404,
    splunkConfig = 404,
    splunkIntegration = 404,
    serviceNowConfig = 404,
  } = scenario;

  const write = echoAndRecord(record);
  const remove = acceptAndRecord(record);

  /* A configuration the screen removes stays removed, so a read after it is refused as the server refuses one. */
  const stored = { slackConfig };

  server.use(
    http.get(`*/${IntegrationEndpoints.projectGithub('*')}`, () =>
      answerOr(githubRepo, reason.github)
    ),
    http.post(`*/${IntegrationEndpoints.projectGithub('*')}`, ({ request }) => write(request)),
    http.delete(`*/${IntegrationEndpoints.projectGithub('*')}`, ({ request }) => remove(request)),

    http.get(`*/${IntegrationEndpoints.organizationGithubRepos('*')}`, () =>
      typeof githubRepos === 'number'
        ? refuse(githubRepos, reason.github)
        : HttpResponse.json(page(githubRepos))
    ),

    http.get(`*/${IntegrationEndpoints.projectJira('*')}`, () => answerOr(jiraRepo, reason.jira)),
    http.post(`*/${IntegrationEndpoints.projectJira('*')}`, ({ request }) => write(request)),
    http.delete(`*/${IntegrationEndpoints.projectJira('*')}`, ({ request }) => remove(request)),

    http.get(`*/${IntegrationEndpoints.organizationJiraProjects('*')}`, () =>
      typeof jiraProjects === 'number'
        ? refuse(jiraProjects, reason.jira)
        : HttpResponse.json(page(jiraProjects))
    ),

    http.get(`*/${IntegrationEndpoints.projectSlack('*')}`, () =>
      answerOr(stored.slackConfig, reason.slack)
    ),
    http.post(`*/${IntegrationEndpoints.projectSlack('*')}`, ({ request }) => write(request)),

    http.delete(`*/${IntegrationEndpoints.projectSlack('*')}`, ({ request }) => {
      stored.slackConfig = 404;

      return remove(request);
    }),

    http.get(`*/${IntegrationEndpoints.organizationSlack('*')}`, () =>
      answerOr(slackIntegration, reason.slack)
    ),

    http.get(`*/${IntegrationEndpoints.projectSplunk('*')}`, () =>
      answerOr(splunkConfig, reason.splunk)
    ),
    http.post(`*/${IntegrationEndpoints.projectSplunk('*')}`, ({ request }) => write(request)),
    http.delete(`*/${IntegrationEndpoints.projectSplunk('*')}`, ({ request }) => remove(request)),

    http.get(`*/${IntegrationEndpoints.organizationSplunk('*')}`, () =>
      answerOr(splunkIntegration, reason.splunk)
    ),

    http.get(`*/${IntegrationEndpoints.projectServiceNow('*')}`, () =>
      answerOr(serviceNowConfig, reason.serviceNow)
    ),
    http.post(`*/${IntegrationEndpoints.projectServiceNow('*')}`, ({ request }) => write(request)),
    http.delete(`*/${IntegrationEndpoints.projectServiceNow('*')}`, ({ request }) =>
      remove(request)
    )
  );

  return sent;
}

/** What the DAST automation tab reads, and what it holds for this project. */
export interface DastAutomationScenario {
  automationPreference?: ApiDsAutomationPreference;
  scanWindow?: ApiScanWindowPreference;
  devicePreference?: ApiDsAutomatedDevicePreference;
  availableDevices?: ApiAvailableAutomatedDevice[];
  scanParameterGroups?: ApiScanParameterGroup[];
  openScenario?: ApiScanParameterGroup;
  scanParameters?: ApiScanParameter[];
  scenarios?: ApiScenario[];
  openScenarioDetail?: ApiScenarioDetail;
  createdRoles?: ApiScenarioRole[];
}

/**
 * Serves everything the project's DAST automation tab reads.
 *
 * The two scenario lists are paged and everything else is a single record, so
 * a test pins only the part it asserts on and the rest answers empty.
 *
 * @param scenario - What this project holds.
 * @returns The writes the screen sent.
 */
export function mockDastAutomation(scenario: DastAutomationScenario = {}) {
  const sent: SentRequest[] = [];
  const record = recordInto(sent);

  const {
    automationPreference = buildAutomationPreference({ dynamic_scan_automation_enabled: false }),
    scanWindow = buildScanWindowPreference(),
    devicePreference = buildDevicePreference(),
    availableDevices = [],
    scanParameterGroups = [],
    openScenario,
    scanParameters = [],
    scenarios = [],
    openScenarioDetail,
    createdRoles = [],
  } = scenario;

  const write = echoAndRecord(record);
  const remove = acceptAndRecord(record);

  /* An accepted scenario change is kept, so a screen that reads the scenario
     again sees what it asked for, as a server would. */
  const stored = { openScenario, scenarioDetail: openScenarioDetail };

  server.use(
    http.get(`*/${DastAutomationEndpoints.automationPreference('*')}`, () =>
      HttpResponse.json(automationPreference)
    ),
    http.put(`*/${DastAutomationEndpoints.automationPreference('*')}`, ({ request }) =>
      write(request)
    ),

    http.get(`*/${DastAutomationEndpoints.scanWindowPreference('*')}`, () =>
      HttpResponse.json(scanWindow)
    ),
    http.put(`*/${DastAutomationEndpoints.scanWindowPreference('*')}`, ({ request }) =>
      write(request)
    ),

    http.get(`*/${DastAutomationEndpoints.devicePreference('*')}`, () =>
      HttpResponse.json(devicePreference)
    ),
    http.put(`*/${DastAutomationEndpoints.devicePreference('*')}`, ({ request }) => write(request)),

    http.get(`*/${DastAutomationEndpoints.availableDevices('*')}`, () =>
      HttpResponse.json(page(availableDevices))
    ),

    http.get(`*/${DastAutomationEndpoints.scanParameterGroups('*')}`, () =>
      HttpResponse.json(page(scanParameterGroups))
    ),
    http.post(`*/${DastAutomationEndpoints.scanParameterGroups('*')}`, ({ request }) =>
      write(request)
    ),
    http.put(`*/${DastAutomationEndpoints.scanParameterGroup('*', '*')}`, async ({ request }) => {
      await record(request.clone());

      const body = (await request.json()) as Partial<ApiScanParameterGroup>;

      if (stored.openScenario) {
        stored.openScenario = { ...stored.openScenario, ...body };
      }

      return HttpResponse.json(body);
    }),
    http.delete(`*/${DastAutomationEndpoints.scanParameterGroup('*', '*')}`, ({ request }) =>
      remove(request)
    ),

    /* The nested paths come first: a wildcard crosses segments, so the scenario's
       own path would otherwise swallow the parameters beneath it. */
    http.get(`*/${DastAutomationEndpoints.scanParameters('*')}`, () =>
      HttpResponse.json(page(scanParameters))
    ),
    http.post(`*/${DastAutomationEndpoints.scanParameters('*')}`, ({ request }) => write(request)),
    http.put(`*/${DastAutomationEndpoints.scanParameter('*', '*')}`, ({ request }) =>
      write(request)
    ),
    http.delete(`*/${DastAutomationEndpoints.scanParameter('*', '*')}`, ({ request }) =>
      remove(request)
    ),

    http.get(`*/${DastAutomationEndpoints.scanParameterGroupById('*')}`, () =>
      stored.openScenario ? HttpResponse.json(stored.openScenario) : refuse(404)
    ),

    /* The one scenario comes first: a wildcard crosses segments, so the list's
       own path would otherwise swallow it. */
    http.get(`*/${DastAutomationEndpoints.scenario('*', '*')}`, () =>
      stored.scenarioDetail ? HttpResponse.json(stored.scenarioDetail) : refuse(404)
    ),

    http.get(`*/${DastAutomationEndpoints.scenarios('*')}`, () =>
      HttpResponse.json(page(scenarios))
    ),

    http.post(
      `*/${DastAutomationEndpoints.scenarioRolesBulkCreate('*', '*')}`,
      async ({ request }) => {
        await record(request.clone());

        return HttpResponse.json(createdRoles);
      }
    ),

    http.put(`*/${DastAutomationEndpoints.scenarioRole('*', '*', '*')}`, ({ request }) =>
      write(request)
    ),
    /* A removed role is taken out of the stored scenario, so the read that follows
       the removal answers without it, as a server would. */
    http.delete(`*/${DastAutomationEndpoints.scenarioRole('*', '*', '*')}`, ({ request }) => {
      const roleId = Number(new URL(request.url).pathname.split('/').filter(Boolean).pop()); // NOSONAR

      if (stored.scenarioDetail) {
        stored.scenarioDetail = {
          ...stored.scenarioDetail,
          roles: stored.scenarioDetail.roles.filter((role) => role.id !== roleId),
          steps: stored.scenarioDetail.steps.filter((step) => step.role !== roleId),
        };
      }

      return remove(request);
    }),

    http.put(
      `*/${DastAutomationEndpoints.scenarioRoleSteps('*', '*', '*')}`,
      async ({ request }) => {
        await record(request.clone());

        return HttpResponse.json(openScenarioDetail ?? {});
      }
    ),

    http.put(`*/${DastAutomationEndpoints.scenarioSteps('*', '*')}`, async ({ request }) => {
      await record(request.clone());

      return HttpResponse.json(openScenarioDetail ?? {});
    }),

    http.patch(`*/${DastAutomationEndpoints.scenarioStep('*', '*', '*')}`, ({ request }) =>
      write(request)
    ),

    http.post(`*/${DastAutomationEndpoints.scenarios('*')}`, ({ request }) => write(request)),
    http.put(`*/${DastAutomationEndpoints.scenario('*', '*')}`, ({ request }) => write(request)),
    http.delete(`*/${DastAutomationEndpoints.scenario('*', '*')}`, ({ request }) =>
      remove(request)
    ),

    http.post(`*/${DastAutomationEndpoints.automatedDastFeatureRequest()}`, ({ request }) =>
      write(request)
    )
  );

  return sent;
}
