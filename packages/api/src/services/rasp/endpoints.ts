import { API_NAMESPACES } from '@irene/api/namespaces';

/** Which half of the assistant answers: live production events, or the imported evals. */
export type RaspAssistantScope = 'production' | 'evals';

/** What Threat Center reads, each an address of its own so that each card waits on its own. */
export type RaspThreatCenterRead =
  | 'summary'
  | 'chart'
  | 'top-detections'
  | 'top-apps'
  | 'patterns'
  | 'health'
  | 'events'
  | 'devices';

/**
 * A path on the RASP console of one organization.
 *
 * Mycroft forwards `organizations/<id>/rasp/<path>` to rasp-api's
 * `/v1/console/<path>` for a member of that organization with `features.rasp`,
 * and answers 404 for any other. Each segment is encoded, since mycroft refuses
 * a path whose segments it cannot read back exactly.
 *
 * @param organizationId - The organization whose console it is.
 * @param segments - The console path, one segment per argument.
 * @returns The path, relative to the API host.
 */
const consolePath = (organizationId: number | string, ...segments: Array<number | string>) =>
  [
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/rasp`,
    ...segments.map((segment) => encodeURIComponent(segment)),
  ].join('/');

/** Paths for the RASP console, reached through mycroft's pass-through to rasp-api. */
export const RaspEndpoints = {
  /** The signed-in member as rasp-api sees them: tenant, role and scopes. */
  me: (organizationId: number | string) => consolePath(organizationId, 'me'),

  /** The organization's readiness: whether its signing key exists yet. */
  tenantReadiness: (organizationId: number | string) =>
    consolePath(organizationId, 'tenant', 'readiness'),

  /** The profile newly enrolled apps start on; PUT changes it. */
  tenantDefaultPolicy: (organizationId: number | string) =>
    consolePath(organizationId, 'tenant', 'default-policy'),

  /** The apps enrolled through the SDK build plugin; POST enrolls one. */
  sdkEnrollments: (organizationId: number | string) =>
    consolePath(organizationId, 'sdk', 'enrollments'),

  /** The public bundle the SDK build plugin embeds for one enrollment. */
  sdkEnrollmentBundle: (organizationId: number | string, enrollmentId: string) =>
    consolePath(organizationId, 'sdk', 'enrollments', enrollmentId, 'bundle'),

  /** The assistant's fixed questions, over production events or the imported evals. */
  assistantAsk: (organizationId: number | string, scope: RaspAssistantScope) =>
    consolePath(organizationId, 'assistant', scope, 'ask'),

  apps: (organizationId: number | string) => consolePath(organizationId, 'apps'),

  /** One of Threat Center's reads: a figure, a chart, a ranking or a list. */
  threatCenter: (
    organizationId: number | string,
    ...read: [RaspThreatCenterRead] | ['events' | 'devices', string]
  ) => consolePath(organizationId, 'threat-center', ...read),

  installs: (organizationId: number | string) => consolePath(organizationId, 'installs'),

  /** Opens an approval to revoke one install; a second operator decides it. */
  installRevokeRequest: (organizationId: number | string, installId: string) =>
    consolePath(organizationId, 'installs', installId, 'revoke-request'),

  /** Opens an approval to restore one revoked install. */
  installRestoreRequest: (organizationId: number | string, installId: string) =>
    consolePath(organizationId, 'installs', installId, 'restore-request'),

  /** Each install's risk score, and the formula behind it. */
  installsRisk: (organizationId: number | string) =>
    consolePath(organizationId, 'installs', 'risk'),

  events: (organizationId: number | string) => consolePath(organizationId, 'events'),

  /** The last day's detections, in total and per app. */
  eventsDigest: (organizationId: number | string) =>
    consolePath(organizationId, 'events', 'digest'),

  /** One event, by the id it carried on the wire. */
  event: (organizationId: number | string, eventId: string) =>
    consolePath(organizationId, 'events', eventId),

  quarantine: (organizationId: number | string) => consolePath(organizationId, 'quarantine'),

  quarantineSummary: (organizationId: number | string) =>
    consolePath(organizationId, 'quarantine', 'summary'),

  audit: (organizationId: number | string) => consolePath(organizationId, 'audit'),

  /** The threat catalog the runtime knows. */
  threats: (organizationId: number | string) => consolePath(organizationId, 'threats'),

  /** Pending and decided approvals. */
  approvals: (organizationId: number | string) => consolePath(organizationId, 'approvals'),

  /** Approves or rejects one approval; an approved publish executes at once. */
  approvalDecide: (organizationId: number | string, approvalId: string) =>
    consolePath(organizationId, 'approvals', approvalId, 'decide'),

  /** Opens an approval to publish a policy for one app. */
  policyPublishRequest: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policies', 'publish-request'),

  /** The app's current policy document, its version and its ETag. */
  policyCurrent: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policies', 'current'),

  /** The exact command the next publish would store, without storing it. */
  policyPreview: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policies', 'preview'),

  /** Protection profiles; POST creates one. */
  profiles: (organizationId: number | string) => consolePath(organizationId, 'profiles'),

  /** The app's on-device messages; PUT sets one. */
  messages: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'messages'),

  /** One message, by language and key, which DELETE removes. */
  message: (organizationId: number | string, appId: string, language: string, key: string) =>
    consolePath(organizationId, 'apps', appId, 'messages', language, key),

  /** The app's whole locale table, as the wrap embeds it. */
  messagesTable: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'messages', 'table'),

  /** Recurring attack patterns over a window of hours. */
  patterns: (organizationId: number | string) => consolePath(organizationId, 'patterns'),

  /** How many installs report, and how many have gone silent. */
  health: (organizationId: number | string) => consolePath(organizationId, 'health'),

  search: (organizationId: number | string) => consolePath(organizationId, 'search'),

  /** Scheduled reports; POST schedules one. */
  reports: (organizationId: number | string) => consolePath(organizationId, 'reports'),

  report: (organizationId: number | string, reportId: string) =>
    consolePath(organizationId, 'reports', reportId),

  /** POST pauses a report, resumes it, or brings a deleted one back. */
  reportAction: (
    organizationId: number | string,
    reportId: string,
    action: 'pause' | 'resume' | 'restore'
  ) => consolePath(organizationId, 'reports', reportId, action),

  /** What a report says about the latest period that ended. */
  reportPeriod: (organizationId: number | string, reportId: string) =>
    consolePath(organizationId, 'reports', reportId, 'periods', 'latest'),

  /** The same period as a file. */
  reportDownload: (organizationId: number | string, reportId: string) =>
    consolePath(organizationId, 'reports', reportId, 'periods', 'latest', 'download'),

  /** Where events go besides the console; POST adds one. */
  integrations: (organizationId: number | string) => consolePath(organizationId, 'integrations'),

  integration: (organizationId: number | string, integrationId: string) =>
    consolePath(organizationId, 'integrations', integrationId),

  /** POST says whether Splunk takes a token, and saves nothing. */
  splunkCheck: (organizationId: number | string) =>
    consolePath(organizationId, 'integrations', 'check-splunk'),

  /** POST does one thing to an integration. */
  integrationAction: (
    organizationId: number | string,
    integrationId: string,
    action: 'pause' | 'resume' | 'test' | 'rotate-secret' | 'resend-failed'
  ) => consolePath(organizationId, 'integrations', integrationId, action),

  /** An integration's last 24 hours. */
  integrationSummary: (organizationId: number | string, integrationId: string) =>
    consolePath(organizationId, 'integrations', integrationId, 'summary'),

  /** An event as an integration would get it. */
  integrationSample: (organizationId: number | string, integrationId: string) =>
    consolePath(organizationId, 'integrations', integrationId, 'sample'),

  /** An integration's outbox: what was delivered, what waits and what failed. */
  integrationDeliveries: (organizationId: number | string, integrationId: string) =>
    consolePath(organizationId, 'integrations', integrationId, 'deliveries'),

  integrationDelivery: (
    organizationId: number | string,
    integrationId: string,
    deliveryId: string
  ) => consolePath(organizationId, 'integrations', integrationId, 'deliveries', deliveryId),

  /** POST sends one delivery again. */
  integrationReplay: (organizationId: number | string, integrationId: string, deliveryId: string) =>
    consolePath(organizationId, 'integrations', integrationId, 'outbox', deliveryId, 'replay'),

  /** The app's wrap jobs; POST uploads a binary to wrap. */
  appBuilds: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'builds'),

  /** The app's settings; PATCH changes them. */
  appSettings: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'settings'),

  /** What is live of the app's policy, and what waits. */
  appPolicy: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policy'),

  /** What each protection does in the live policy. */
  appPolicyResponses: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policy', 'responses'),

  /** The policy's versions. */
  appPolicyVersions: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policy', 'versions'),

  /** Who asked for what about the policy. */
  appPolicyActivity: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policy', 'activity'),

  /** Asks for a version with other responses. */
  appPolicyPublish: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policy', 'publish'),

  /** Asks for the live responses on more installs. */
  appPolicyRollout: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policy', 'rollout'),

  /** Asks for the settings of an earlier version. */
  appPolicyRollback: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'policies', 'rollback-request'),

  /** The app's API keys; POST makes one. */
  appKeys: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'keys'),

  /** DELETE revokes one API key. */
  appKey: (organizationId: number | string, appId: string, keyId: string) =>
    consolePath(organizationId, 'apps', appId, 'keys', keyId),

  /** The app's latest build, policy, licence and window of events, joined. */
  appOverview: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'overview'),

  /** The app's capability catalog. */
  appCapabilities: (organizationId: number | string, appId: string) =>
    consolePath(organizationId, 'apps', appId, 'capabilities'),

  build: (organizationId: number | string, buildId: string) =>
    consolePath(organizationId, 'builds', buildId),

  /** The wrapped binary a finished build produced. */
  buildArtefact: (organizationId: number | string, buildId: string) =>
    consolePath(organizationId, 'builds', buildId, 'artefact'),

  /** The organization's production events over a bounded window. */
  overview: (organizationId: number | string) => consolePath(organizationId, 'overview'),

  evalRuns: (organizationId: number | string) => consolePath(organizationId, 'evals', 'runs'),

  evalRun: (organizationId: number | string, runId: string) =>
    consolePath(organizationId, 'evals', 'runs', runId),

  evalRunCases: (organizationId: number | string, runId: string) =>
    consolePath(organizationId, 'evals', 'runs', runId, 'cases'),

  evalCase: (organizationId: number | string, caseId: string) =>
    consolePath(organizationId, 'evals', 'cases', caseId),

  evalEvidence: (organizationId: number | string, evidenceId: string) =>
    consolePath(organizationId, 'evals', 'evidence', evidenceId),

  evalCompare: (organizationId: number | string) => consolePath(organizationId, 'evals', 'compare'),

  /** The organization's entitlement ledger; POST grants an entitlement. */
  licensing: (organizationId: number | string) => consolePath(organizationId, 'licensing'),

  /** The licence signing keys and their custody. */
  licensingKeyStatus: (organizationId: number | string) =>
    consolePath(organizationId, 'licensing', 'key-status'),

  /** Revokes one entitlement of the ledger. */
  licensingRevoke: (organizationId: number | string, entitlementId: string) =>
    consolePath(organizationId, 'licensing', entitlementId, 'revoke'),
};
