/** The severity a finding has to reach before an integration reports it. */
export type ApiRiskThreshold = 1 | 2 | 3 | 4;

/** What a project reports to a sink that carries nothing but a threshold. */
export interface ApiThresholdConfig {
  id: number;
  risk_threshold: ApiRiskThreshold;
}

/** The threshold sent when a sink's configuration is saved. */
export interface ApiThresholdConfigRequest {
  risk_threshold: ApiRiskThreshold;
}

/** The account a GitHub repository belongs to. */
export interface ApiGithubRepoOwner {
  login: string;
  avatar_url: string;
  html_url: string;
}

/** One repository the organization's GitHub account can file against. */
export interface ApiGithubRepoDetails {
  full_name: string;
  html_url: string;
  name: string;
  owner: ApiGithubRepoOwner;
}

/** The GitHub repository a project files its findings against. */
export interface ApiGithubRepo {
  id: number;
  account: string;
  repo: string;
  risk_threshold: ApiRiskThreshold;
  repo_details: ApiGithubRepoDetails | null;
}

/** The repository and threshold sent when a project's GitHub config is saved. */
export interface ApiGithubRepoRequest {
  account: string;
  repo: string;
  risk_threshold: ApiRiskThreshold;
}

/** One Jira project the organization's Jira account can file against. */
export interface ApiJiraProject {
  id: string;
  key: string;
  name: string;
}

/** The Jira project a project files its findings against. */
export interface ApiJiraRepo {
  id: number;
  project_key: string;
  project_name: string;
  risk_threshold: ApiRiskThreshold;
}

/** The Jira project and threshold sent when a project's Jira config is saved. */
export interface ApiJiraRepoRequest {
  project_key: string;
  project_name: string;
  risk_threshold: ApiRiskThreshold;
}

/** The organization's Slack credentials, read to tell a missing connection from a missing config. */
export interface ApiSlackIntegration {
  api_token: string | null;
  channel_id: string | null;
}

/** The organization's Splunk instance, read to tell a missing connection from a missing config. */
export interface ApiSplunkIntegration {
  id: number;
  instance_url: string | null;
  hec_token: string | null;
  vulnerability_index: string | null;
}
