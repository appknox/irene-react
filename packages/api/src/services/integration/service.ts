import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiGithubRepo,
  ApiGithubRepoDetails,
  ApiGithubRepoRequest,
  ApiJiraProject,
  ApiJiraRepo,
  ApiJiraRepoRequest,
  ApiSlackIntegration,
  ApiSplunkIntegration,
  ApiThresholdConfig,
  ApiThresholdConfigRequest,
} from '@irene/api/services/integration';

import { IntegrationEndpoints } from './endpoints';

/** The request options that abandon a call the server has not answered in time. */
const withRequestTimeout = () => ({ signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) });

/** Talks to the issue trackers and log sinks a project reports its findings to. */
export default class IntegrationService {
  /**
   * Fetches the GitHub repository a project files its findings against.
   *
   * @param projectId - The project to read.
   * @returns The repository, the threshold, and GitHub's own details for the repository.
   */
  public static readonly getGithubRepo = (projectId: number | string) =>
    apiRequest.get<ApiGithubRepo>(
      IntegrationEndpoints.projectGithub(projectId),
      withRequestTimeout()
    );

  /**
   * Saves the GitHub repository a project files its findings against.
   *
   * @param projectId - The project to save against.
   * @param data - The account, the repository, and the threshold.
   * @returns The saved configuration.
   */
  public static readonly updateGithubRepo = (
    projectId: number | string,
    data: ApiGithubRepoRequest
  ) =>
    apiRequest.post<ApiGithubRepo>(
      IntegrationEndpoints.projectGithub(projectId),
      data,
      withRequestTimeout()
    );

  /**
   * Stops a project filing its findings on GitHub.
   *
   * @param projectId - The project to clear against.
   */
  public static readonly deleteGithubRepo = (projectId: number | string) =>
    apiRequest.delete<void>(IntegrationEndpoints.projectGithub(projectId), withRequestTimeout());

  /**
   * Fetches every repository the organization's GitHub account can file against.
   *
   * @param organizationId - The organization whose GitHub account is connected.
   * @returns The repositories, as GitHub itself describes them.
   */
  public static readonly getGithubRepos = async (organizationId: number | string) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiGithubRepoDetails>>(
      IntegrationEndpoints.organizationGithubRepos(organizationId),
      withRequestTimeout()
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches the Jira project a project files its findings against.
   *
   * @param projectId - The project to read.
   * @returns The Jira project key, its name, and the threshold.
   */
  public static readonly getJiraRepo = (projectId: number | string) =>
    apiRequest.get<ApiJiraRepo>(IntegrationEndpoints.projectJira(projectId), withRequestTimeout());

  /**
   * Saves the Jira project a project files its findings against.
   *
   * @param projectId - The project to save against.
   * @param data - The Jira project key, its name, and the threshold.
   * @returns The saved configuration.
   */
  public static readonly updateJiraRepo = (projectId: number | string, data: ApiJiraRepoRequest) =>
    apiRequest.post<ApiJiraRepo>(
      IntegrationEndpoints.projectJira(projectId),
      data,
      withRequestTimeout()
    );

  /**
   * Stops a project filing its findings on Jira.
   *
   * @param projectId - The project to clear against.
   */
  public static readonly deleteJiraRepo = (projectId: number | string) =>
    apiRequest.delete<void>(IntegrationEndpoints.projectJira(projectId), withRequestTimeout());

  /**
   * Fetches every Jira project the organization's Jira account can file against.
   *
   * @param organizationId - The organization whose Jira account is connected.
   * @returns The Jira projects, each with the key the issue is filed under.
   */
  public static readonly getJiraProjects = async (organizationId: number | string) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiJiraProject>>(
      IntegrationEndpoints.organizationJiraProjects(organizationId),
      withRequestTimeout()
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches the severity at which a project posts to Slack.
   *
   * @param projectId - The project to read.
   * @returns The threshold.
   */
  public static readonly getSlackConfig = (projectId: number | string) =>
    apiRequest.get<ApiThresholdConfig>(
      IntegrationEndpoints.projectSlack(projectId),
      withRequestTimeout()
    );

  /**
   * Saves the severity at which a project posts to Slack.
   *
   * @param projectId - The project to save against.
   * @param data - The threshold.
   * @returns The saved configuration.
   */
  public static readonly updateSlackConfig = (
    projectId: number | string,
    data: ApiThresholdConfigRequest
  ) =>
    apiRequest.post<ApiThresholdConfig>(
      IntegrationEndpoints.projectSlack(projectId),
      data,
      withRequestTimeout()
    );

  /**
   * Stops a project posting to Slack.
   *
   * @param projectId - The project to clear against.
   */
  public static readonly deleteSlackConfig = (projectId: number | string) =>
    apiRequest.delete<void>(IntegrationEndpoints.projectSlack(projectId), withRequestTimeout());

  /**
   * Fetches the organization's Slack credentials.
   *
   * A project can only post where the organization itself is connected, so this
   * tells a project with no threshold set apart from an organization with no Slack.
   *
   * @param organizationId - The organization to read.
   * @returns The token and the channel, either of which may be missing.
   */
  public static readonly getSlackIntegration = (organizationId: number | string) =>
    apiRequest.get<ApiSlackIntegration>(
      IntegrationEndpoints.organizationSlack(organizationId),
      withRequestTimeout()
    );

  /**
   * Fetches the severity at which a project posts to Splunk.
   *
   * @param projectId - The project to read.
   * @returns The threshold.
   */
  public static readonly getSplunkConfig = (projectId: number | string) =>
    apiRequest.get<ApiThresholdConfig>(
      IntegrationEndpoints.projectSplunk(projectId),
      withRequestTimeout()
    );

  /**
   * Saves the severity at which a project posts to Splunk.
   *
   * @param projectId - The project to save against.
   * @param data - The threshold.
   * @returns The saved configuration.
   */
  public static readonly updateSplunkConfig = (
    projectId: number | string,
    data: ApiThresholdConfigRequest
  ) =>
    apiRequest.post<ApiThresholdConfig>(
      IntegrationEndpoints.projectSplunk(projectId),
      data,
      withRequestTimeout()
    );

  /**
   * Stops a project posting to Splunk.
   *
   * @param projectId - The project to clear against.
   */
  public static readonly deleteSplunkConfig = (projectId: number | string) =>
    apiRequest.delete<void>(IntegrationEndpoints.projectSplunk(projectId), withRequestTimeout());

  /**
   * Fetches the organization's Splunk instance.
   *
   * A project can only post where the organization itself is connected, so this
   * tells a project with no threshold set apart from an organization with no Splunk.
   *
   * @param organizationId - The organization to read.
   * @returns The instance URL and the index, either of which may be missing.
   */
  public static readonly getSplunkIntegration = (organizationId: number | string) =>
    apiRequest.get<ApiSplunkIntegration>(
      IntegrationEndpoints.organizationSplunk(organizationId),
      withRequestTimeout()
    );

  /**
   * Fetches the severity at which a project raises a ServiceNow incident.
   *
   * @param projectId - The project to read.
   * @returns The threshold.
   */
  public static readonly getServiceNowConfig = (projectId: number | string) =>
    apiRequest.get<ApiThresholdConfig>(
      IntegrationEndpoints.projectServiceNow(projectId),
      withRequestTimeout()
    );

  /**
   * Saves the severity at which a project raises a ServiceNow incident.
   *
   * @param projectId - The project to save against.
   * @param data - The threshold.
   * @returns The saved configuration.
   */
  public static readonly updateServiceNowConfig = (
    projectId: number | string,
    data: ApiThresholdConfigRequest
  ) =>
    apiRequest.post<ApiThresholdConfig>(
      IntegrationEndpoints.projectServiceNow(projectId),
      data,
      withRequestTimeout()
    );

  /**
   * Stops a project raising ServiceNow incidents.
   *
   * @param projectId - The project to clear against.
   */
  public static readonly deleteServiceNowConfig = (projectId: number | string) =>
    apiRequest.delete<void>(
      IntegrationEndpoints.projectServiceNow(projectId),
      withRequestTimeout()
    );
}
