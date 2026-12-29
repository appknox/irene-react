import { queryOptions } from '@tanstack/react-query';
import { IntegrationService } from '@irene/api/services/integration';

/** The cache keys for everything one project's integrations tab reads. */
export const integrationKeys = {
  all: () => ['project-integrations'] as const,

  githubRepo: (projectId: number | string) =>
    [...integrationKeys.all(), 'github-repo', String(projectId)] as const,

  githubRepos: (organizationId: number | string) =>
    [...integrationKeys.all(), 'github-repos', organizationId] as const,

  jiraRepo: (projectId: number | string) =>
    [...integrationKeys.all(), 'jira-repo', String(projectId)] as const,

  jiraProjects: (organizationId: number | string) =>
    [...integrationKeys.all(), 'jira-projects', organizationId] as const,

  slackConfig: (projectId: number | string) =>
    [...integrationKeys.all(), 'slack-config', String(projectId)] as const,

  slackIntegration: (organizationId: number | string) =>
    [...integrationKeys.all(), 'slack-integration', organizationId] as const,

  splunkConfig: (projectId: number | string) =>
    [...integrationKeys.all(), 'splunk-config', String(projectId)] as const,

  splunkIntegration: (organizationId: number | string) =>
    [...integrationKeys.all(), 'splunk-integration', organizationId] as const,

  serviceNowConfig: (projectId: number | string) =>
    [...integrationKeys.all(), 'service-now-config', String(projectId)] as const,
};

/**
 * Reads the GitHub repository a project files its findings against.
 *
 * @param projectId - The project to read.
 */
export const githubRepoOptions = (projectId: number | string) =>
  queryOptions({
    queryKey: integrationKeys.githubRepo(projectId),
    queryFn: () => IntegrationService.getGithubRepo(projectId),
    retry: false,
  });

/**
 * Reads every repository the organization's GitHub account can file against.
 *
 * @param organizationId - The organization whose GitHub account is connected.
 * @param enabled - Whether to ask at all, which is held back until GitHub is known to be connected.
 */
export const githubReposOptions = (organizationId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: integrationKeys.githubRepos(organizationId),
    queryFn: () => IntegrationService.getGithubRepos(organizationId),
    enabled,
    retry: false,
  });

/**
 * Reads the Jira project a project files its findings against.
 *
 * @param projectId - The project to read.
 */
export const jiraRepoOptions = (projectId: number | string) =>
  queryOptions({
    queryKey: integrationKeys.jiraRepo(projectId),
    queryFn: () => IntegrationService.getJiraRepo(projectId),
    retry: false,
  });

/**
 * Reads every Jira project the organization's Jira account can file against.
 *
 * @param organizationId - The organization whose Jira account is connected.
 * @param enabled - Whether to ask at all, which is held back until Jira is known to be connected.
 */
export const jiraProjectsOptions = (organizationId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: integrationKeys.jiraProjects(organizationId),
    queryFn: () => IntegrationService.getJiraProjects(organizationId),
    enabled,
    retry: false,
  });

/**
 * Reads the severity at which a project posts to Slack.
 *
 * @param projectId - The project to read.
 * @param enabled - Whether to ask at all, which is held back until Slack is known to be connected.
 */
export const slackConfigOptions = (projectId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: integrationKeys.slackConfig(projectId),
    queryFn: () => IntegrationService.getSlackConfig(projectId),
    enabled,
    retry: false,
  });

/**
 * Reads the organization's Slack credentials.
 *
 * @param organizationId - The organization to read.
 */
export const slackIntegrationOptions = (organizationId: number | string) =>
  queryOptions({
    queryKey: integrationKeys.slackIntegration(organizationId),
    queryFn: () => IntegrationService.getSlackIntegration(organizationId),
    retry: false,
  });

/**
 * Reads the severity at which a project posts to Splunk.
 *
 * @param projectId - The project to read.
 */
export const splunkConfigOptions = (projectId: number | string) =>
  queryOptions({
    queryKey: integrationKeys.splunkConfig(projectId),
    queryFn: () => IntegrationService.getSplunkConfig(projectId),
    retry: false,
  });

/**
 * Reads the organization's Splunk instance.
 *
 * @param organizationId - The organization to read.
 * @param enabled - Whether to ask at all, which is held back until the project's own config has answered.
 */
export const splunkIntegrationOptions = (organizationId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: integrationKeys.splunkIntegration(organizationId),
    queryFn: () => IntegrationService.getSplunkIntegration(organizationId),
    enabled,
    retry: false,
  });

/**
 * Reads the severity at which a project raises a ServiceNow incident.
 *
 * @param projectId - The project to read.
 */
export const serviceNowConfigOptions = (projectId: number | string) =>
  queryOptions({
    queryKey: integrationKeys.serviceNowConfig(projectId),
    queryFn: () => IntegrationService.getServiceNowConfig(projectId),
    retry: false,
  });
