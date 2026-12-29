import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the issue trackers and log sinks a project reports its findings to. */
export const IntegrationEndpoints = {
  /** The GitHub repository a project files its findings against. */
  projectGithub: (projectId: number | string) =>
    `${API_NAMESPACES.v1}/projects/${encodeURIComponent(projectId)}/github` as const,

  /** Every repository the organization's GitHub account can file against. */
  organizationGithubRepos: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/github_repos` as const,

  /** The Jira project a project files its findings against. */
  projectJira: (projectId: number | string) =>
    `${API_NAMESPACES.v1}/projects/${encodeURIComponent(projectId)}/jira` as const,

  /** Every Jira project the organization's Jira account can file against. */
  organizationJiraProjects: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/jira_projects` as const,

  /** The severity at which a project posts to Slack. */
  projectSlack: (projectId: number | string) =>
    `${API_NAMESPACES.v1}/projects/${encodeURIComponent(projectId)}/slack` as const,

  /** The organization's Slack credentials, which say whether Slack is connected at all. */
  organizationSlack: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/slack` as const,

  /** The severity at which a project posts to Splunk. */
  projectSplunk: (projectId: number | string) =>
    `${API_NAMESPACES.v1}/projects/${encodeURIComponent(projectId)}/splunk` as const,

  /** The organization's Splunk instance, which says whether Splunk is connected at all. */
  organizationSplunk: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/splunk` as const,

  /** The severity at which a project raises a ServiceNow incident. */
  projectServiceNow: (projectId: number | string) =>
    `${API_NAMESPACES.v1}/projects/${encodeURIComponent(projectId)}/servicenow` as const,
};
