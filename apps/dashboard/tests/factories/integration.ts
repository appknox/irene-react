import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';

import type {
  ApiGithubRepo,
  ApiGithubRepoDetails,
  ApiJiraProject,
  ApiJiraRepo,
  ApiRiskThreshold,
  ApiSlackIntegration,
  ApiSplunkIntegration,
  ApiThresholdConfig,
} from '@irene/api/services/integration';

const threshold = () =>
  faker.helpers.arrayElement([
    ENUMS.THRESHOLD.LOW,
    ENUMS.THRESHOLD.MEDIUM,
    ENUMS.THRESHOLD.HIGH,
    ENUMS.THRESHOLD.CRITICAL,
  ]) as ApiRiskThreshold;

/** The severity a sink reports at, for Slack, Splunk and ServiceNow alike. */
export const buildThresholdConfig = (
  overrides: Partial<ApiThresholdConfig> = {}
): ApiThresholdConfig => ({
  id: faker.number.int({ min: 1, max: 1000 }),
  risk_threshold: threshold(),
  ...overrides,
});

/** One repository as GitHub itself describes it. */
export const buildGithubRepoDetails = (
  overrides: Partial<ApiGithubRepoDetails> = {}
): ApiGithubRepoDetails => {
  const login = faker.internet.username();
  const name = faker.word.noun();

  return {
    full_name: `${login}/${name}`,
    html_url: `https://github.com/${login}/${name}`,
    name,
    owner: {
      login,
      avatar_url: faker.image.avatar(),
      html_url: `https://github.com/${login}`,
    },
    ...overrides,
  };
};

/** The GitHub repository a project files its findings against. */
export const buildGithubRepo = (overrides: Partial<ApiGithubRepo> = {}): ApiGithubRepo => {
  const details = buildGithubRepoDetails();

  return {
    id: faker.number.int({ min: 1, max: 1000 }),
    account: details.owner.login,
    repo: details.name,
    risk_threshold: threshold(),
    repo_details: details,
    ...overrides,
  };
};

/** One Jira project the organization's account can file against. */
export const buildJiraProject = (overrides: Partial<ApiJiraProject> = {}): ApiJiraProject => ({
  id: String(faker.number.int({ min: 1, max: 1000 })),
  key: faker.string.alpha({ length: 3, casing: 'upper' }),
  name: faker.company.name(),
  ...overrides,
});

/** The Jira project a project files its findings against. */
export const buildJiraRepo = (overrides: Partial<ApiJiraRepo> = {}): ApiJiraRepo => ({
  id: faker.number.int({ min: 1, max: 1000 }),
  project_key: faker.string.alpha({ length: 3, casing: 'upper' }),
  project_name: faker.company.name(),
  risk_threshold: threshold(),
  ...overrides,
});

/** The organization's Slack credentials. */
export const buildSlackIntegration = (
  overrides: Partial<ApiSlackIntegration> = {}
): ApiSlackIntegration => ({
  api_token: faker.string.alphanumeric(20),
  channel_id: faker.string.alphanumeric(10),
  ...overrides,
});

/** The organization's Splunk instance. */
export const buildSplunkIntegration = (
  overrides: Partial<ApiSplunkIntegration> = {}
): ApiSplunkIntegration => ({
  id: faker.number.int({ min: 1, max: 1000 }),
  instance_url: faker.internet.url(),
  hec_token: faker.string.alphanumeric(20),
  vulnerability_index: faker.word.noun(),
  ...overrides,
});
