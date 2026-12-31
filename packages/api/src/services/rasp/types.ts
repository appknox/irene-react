import type { RaspBuildStatus } from './builds';
import type { RaspDeliveryStatus, RaspIntegrationStatus } from './integrations';
import type { RaspReportCadence, RaspReportMonthDay } from './reports';
import type { ApiRaspThreatBucket, ApiRaspTopDetection, RaspThreatSeverity } from './threat-center';

/**
 * The shapes the RASP console reads and sends, as rasp-api serves them under
 * `/v1/console`. Ported from the standalone RASP console's client; each name
 * keeps the source's, prefixed `ApiRasp`.
 */

/**
 * ============================================================
 * MEMBER AND TENANT
 * ============================================================
 */

/** The signed-in member as rasp-api sees them. */
export interface ApiRaspMeRow {
  tenant: string;
  subject: string;
  role: string;
  scopes: string[];
}

export interface ApiRaspTenantReadiness {
  slug: string;
  name: string;
  state: string;
  signingKeyReady: boolean;
}

/** The profile newly enrolled apps start on, pinned to one revision. */
export interface ApiRaspDefaultPolicy {
  profileId: string;
  profileName: string;
  revision: number;
  mode: string;
}

/**
 * ============================================================
 * SDK ONBOARDING
 * ============================================================
 */

export interface ApiRaspSdkIntegrationRow {
  id: string;
  appId: string;
  platform: 'android';
  enrollmentRef: string;
  releaseDigest: string;
  certSha256: string;
  releaseTrust: 'declared' | 'revoked';
  createdAt: string;
}

/** What the SDK build plugin embeds: public keys and pins, never a secret. */
export interface ApiRaspSdkPublicBundle {
  formatVersion: number;
  carrier: 'android-sdk';
  releaseTrust: 'declared';
  appId: string;
  platform: 'android';
  enrollmentVersion: number;
  enrollmentRef: string;
  releaseDigest: string;
  certSha256: string;
  telemetryUrl: string;
  telemetryPins: string[];
  policyKeyId: string;
  policyPublicKeyBase64: string;
}

export interface ApiRaspSdkEnrollRequest {
  appId: string;
  platform: 'android';
  certSha256: string;
  releaseDigest: string;
}

/**
 * ============================================================
 * ASSISTANT
 * ============================================================
 */

/** A fixed set of aggregate questions; arbitrary text never becomes SQL. */
export type ApiRaspAssistantIntent = 'detection_trend' | 'threat_family_mix' | 'eval_evidence_mix';

export type ApiRaspAssistantState = 'ready' | 'empty' | 'stale' | 'suppressed' | 'unavailable';

/** The locales the assistant answers in. */
export type ApiRaspAssistantLocale = 'en' | 'de';

/** One measured value, or why there is none. */
export interface ApiRaspAssistantValue {
  value: number | null;
  state: 'measured' | 'unknown' | 'suppressed';
}

export interface ApiRaspAssistantAnswer {
  state: ApiRaspAssistantState;
  completeness: 'complete' | 'unknown';
  intent: ApiRaspAssistantIntent;
  window: { from: string; to: string; bucket: 'hour' | 'day' } | null;
  asOf: string | null;
  metricVersion: number;
  headline: string;
  explanation?: string | null;
  facts: Array<ApiRaspAssistantValue & { id: string; unit: string }>;
  chart: {
    kind: 'line' | 'bar';
    title: string;
    categories: string[];
    series: { id: string; values: ApiRaspAssistantValue[] }[];
  } | null;
  tableRows: { label: string; value: number | null; prior?: number | null }[];
  sources: { id: string; table: string; status: string; completeThrough: string | null }[];
  limitations: string[];
}

/**
 * ============================================================
 * APPS, INSTALLS AND EVENTS
 * ============================================================
 */

export interface ApiRaspAppRow {
  path?: 'wrapped' | 'sdk' | 'unknown';
  appId: string;
  platform: string;
  createdAt: string;

  /* NOT AGREED. The backend proposes these two and sends neither yet. */
  name?: string | null;
  iconUrl?: string | null;

  /* Missing from a rasp-api older than its list of apps with these facts. */
  production?: RaspAppProduction | null;
  policy?: RaspAppPolicy | null;
  detections?: { total: number; days: number[] } | null;
  lastActiveAt?: string | null;
}

/** How the newest good build of an app stands. */
export type RaspAppProductionStatus = 'protected' | 'protected_with_warnings' | 'license_expired';

/** The newest good build of an app. */
export interface RaspAppProduction {
  /** The version inside the file; null while rasp-api does not record it. */
  version: string | null;
  status: RaspAppProductionStatus;
}

/** The newest live policy of an app; a rollout of 100 has reached every install. */
export interface RaspAppPolicy {
  version: number;
  rolloutPercent: number;
}

/**
 * One app as the list of apps shows it, whatever rasp-api calls its fields. A
 * null is a value the app does not have, or that rasp-api did not send.
 */
export interface RaspAppListItem {
  id: string;
  name: string | null;
  packageName: string;
  platform: string;
  iconUrl: string | null;
  protectedVia: 'wrapper' | 'sdk' | null;
  production: RaspAppProduction | null;
  policy: RaspAppPolicy | null;

  /** Detections on each of the last seven days, oldest first. */
  dailyDetections: number[] | null;

  /** When the app was last active, or enrolled when that is not known. */
  lastActiveAt: string;
}

export interface ApiRaspInstallRow {
  /** The primary key, which the revoke and restore routes resolve. */
  id: string;
  installId: string;
  appId: string;
  state: string;
  algorithm: string;
  platform?: string;
  appVersion?: string;
  policyVersionServed?: number | null;
  firstSeenAt?: string;
  lastSeenAt?: string;
}

export interface ApiRaspInstallsRequest {
  state?: string;
  appId?: string;
  limit?: number;
  offset?: number;
}

export interface ApiRaspEventRow {
  seq: number;
  appId: string;
  action: string;
  buildId: string;
  eventId: string;
  category: string;
  evidence?: Record<string, unknown>;
  severity: string;
  threatId: string;
  agreement?: string;
  installId: string;
  osVersion: string;
  riskScore: number;
  timestamp: string;
  confidence?: number;
  providerId?: string;
}

export interface ApiRaspEventsRequest {
  app_id?: string;
  threat_id?: string;
  install_id?: string;
  severity?: string;
  action?: string;
  cursor?: string;
  limit?: number;
}

export interface ApiRaspEventsPage {
  events: ApiRaspEventRow[];
  total: number;
  totalKind?: string;
  theView?: string;
  schemaVersion?: number;
  nextCursor?: string;
}

export interface ApiRaspEventsDigest {
  detections24h: number;
  blocked24h: number;
  blockedShare: number;
  devices24h: number;
  byApp: { appId: string; count: number; blocked: number }[];
}

export interface ApiRaspQuarantineRow {
  installId: string;
  reasonCode: string;
  payload?: unknown;
  receivedAt?: string;
}

export interface ApiRaspQuarantineSummary {
  total?: number;
  byReason?: Record<string, number>;
  byApp?: Record<string, number>;
  [key: string]: unknown;
}

export interface ApiRaspAuditRow {
  id?: string;
  at?: string;
  actorKind?: string;
  actorId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  reason?: string;
  details?: Record<string, unknown>;
}

export interface ApiRaspThreatRow {
  id: string;
  category: string;
  defaultSeverity: string;
  description: string;
}

/**
 * ============================================================
 * THE CONTROL LOOP
 * ============================================================
 */

export interface ApiRaspApprovalRow {
  id: string;
  action: string;
  payload: Record<string, unknown>;
  requestedBy: string;
  decidedBy: string;
  state: string;
  requestedAt: string;
  decidedAt: string | null;
}

/** What deciding an approval answers: the approval, and what it executed, if anything. */
export interface ApiRaspApprovalDecision {
  approval: ApiRaspApprovalRow;
  executed: { policy?: { appId: string; version: number; rolloutPercent: number } } | null;
}

export interface ApiRaspProfileRow {
  id: string;
  name: string;
  description: string;
  protections: string[];
  defaultResponses: Record<string, { action?: string; requiresAgreement?: boolean }>;
  isBaseline: boolean;
  owner: string;
  assignedApps: number;
  /** The current immutable revision: a build names it and pins it. */
  revision: number;
  updatedAt: string | null;
}

export interface ApiRaspMessageEntryRow {
  id: string;
  appId: string;
  language: string;
  key: string;
  text: string;
}

export interface ApiRaspMessageEntryRequest {
  language: string;
  key: string;
  text: string;
}

/**
 * ============================================================
 * THE PROTECT FLOW
 * ============================================================
 */

export type ApiRaspProtectionMode = 'monitor' | 'protective';

export interface ApiRaspBuildRow {
  id: string;
  kind: string;
  status: string;
  protectionMode: ApiRaspProtectionMode;
  stages: { name: string; state: string }[];
  sourceName: string;
  sourceSha256: string;
  outputName: string;
  outputSha256: string;
  report: Record<string, unknown> | null;
  error: string;
  exitCode: number;
  actor: string;
  profile: string;
  profileId: string;
  createdAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  /** The revision of the profile the build pinned; 0 when it pinned none. */
  profileRevision: number;
  /** The digest of the exact revision content the build was made from. */
  profileRevisionHash: string;

  /** How large the uploaded and the protected file are; null once the file is gone. */
  sourceBytes?: number | null;
  outputBytes?: number | null;
}

/** The profile revision a build pins. */
export interface ApiRaspProfileRevision {
  id: string;
  revision: number;
}

/** A build that has been accepted, whether it answered at once or was queued. */
export interface ApiRaspBuildAccepted {
  buildId: string;
  status: string;
}

/**
 * ============================================================
 * THE DERIVED LAYER
 * ============================================================
 */

export interface ApiRaspPatternRow {
  id: string;
  title: string;
  severity: string;
  count: number;
  deviceCount: number;
  firstSeen: string;
  lastSeen: string | null;
  drillFilter: { threatId: string; appId: string; toolSignature: string | null };
}

export interface ApiRaspPatternsPage {
  patterns: ApiRaspPatternRow[];
  windowHours: number;
  threshold: number;
  labelling: string;
  note: string;
}

export interface ApiRaspHealthRow {
  label: string;
  installsRegistered: number;
  installsReporting24h: number;
  installsSilent24h: number;
  telemetryGaps: number;
  policyVersionsServed: number;
  events24h: number;
  computedAt: string;
}

export interface ApiRaspSearchResult {
  query: string;
  groups: {
    apps: { appId: string; platform: string }[];
    installs: { installId: string; state: string; platform: string }[];
    events: { eventId: string; threatId: string; severity: string }[];
    threats: { threatId: string; name: string }[];
  };
}

export interface ApiRaspRiskRow {
  installPk: string;
  installId: string;
  riskScore: number;
  risky: boolean;
  severityMax: string;
  events: number;
  lastSeenDays: number;
}

export interface ApiRaspRiskPage {
  installs: ApiRaspRiskRow[];
  formula: { weights: Record<string, number>; decayHalfLifeDays: number; riskyWhen: string };
  note: string;
}

/** What a member chooses for a report. `weekday` counts from Monday as 0. */
export interface ApiRaspReportRequest {
  name: string;
  /** The package names it covers; empty for every app. */
  appIds: string[];
  cadence: RaspReportCadence;
  weekday: number;
  monthDay: RaspReportMonthDay;
  hour: number;
  timezone: string;
  recipients: string[];
}

/** What changes in a report, and the revision the change was made on. */
export type ApiRaspReportPatch = Partial<ApiRaspReportRequest> & { revision: number };

export interface ApiRaspReportRow extends ApiRaspReportRequest {
  id: string;
  revision: number;
  paused: boolean;
}

/** The figures of a period, or of one app in it. The share is null without detections. */
export interface ApiRaspReportTotals {
  detections: number;
  devicesAffected: number;
  blocked: number;
  blockedShare: number | null;
}

/** The first and the last day of a period, both part of it, in the report's time zone. */
interface ApiRaspReportDays {
  firstDay: string;
  lastDay: string;
}

export interface ApiRaspReportApp extends ApiRaspReportTotals {
  appId: string;
  platform: string;
  topDetection: string | null;
}

/** What a report says about one period. */
export interface ApiRaspReportPeriod extends ApiRaspReportTotals, ApiRaspReportDays {
  timezone: string;
  cadence: RaspReportCadence;
  /** The period before, null when RASP was not in use for all of it. */
  previous: (ApiRaspReportTotals & ApiRaspReportDays) | null;
  buckets: ApiRaspThreatBucket[];
  topDetections: ApiRaspTopDetection[];
  apps: ApiRaspReportApp[];
}

/** Which detections an integration gets, and whether they name the user and the session. */
export interface ApiRaspIntegrationFilters {
  /** The apps, empty for all of them. */
  appIds: string[];
  minSeverity: RaspThreatSeverity;
  includeIds: boolean;
}

/** One place events go to besides the console. Its token or secret is never read. */
export interface ApiRaspIntegrationRow extends ApiRaspIntegrationFilters {
  id: string;
  kind: string;
  name: string;
  url: string;
  index: string;
  state: string;
  status: RaspIntegrationStatus;
  settingsRevision: number;
  failures: number;
  delivered: number;
  lastAttemptAt: string | null;
  lastErrorClass: string;
  lastStatusCode: number | null;
  failingSince: string | null;
  createdAt: string;
  /** The member's address, empty when rasp-api cannot name them. */
  createdBy: string;
  pausedAt: string | null;
  /** Who paused it, empty when rasp-api cannot name them, null when it paused itself. */
  pausedBy: string | null;
}

export interface ApiRaspIntegrationRequest extends ApiRaspIntegrationFilters {
  kind: 'splunk' | 'webhook';
  name: string;
  url: string;
  index?: string;
  /** Splunk's token. */
  secret?: string;
  /** Asks rasp-api to make a webhook's signing secret, which only its answer holds. */
  generateSecret?: boolean;
}

/** What changes, and the revision of the settings the change was made on. */
export interface ApiRaspIntegrationPatch extends Partial<ApiRaspIntegrationFilters> {
  settingsRevision: number;
  name?: string;
  url?: string;
  index?: string;
  token?: string;
}

/** How a receiver answered: its status when it sent one, and the kind of failure. */
export interface ApiRaspIntegrationAnswer {
  statusCode: number | null;
  errorClass: string;
}

export interface ApiRaspSplunkCheck extends ApiRaspIntegrationAnswer {
  accepted: boolean;
}

export interface ApiRaspIntegrationTest extends ApiRaspIntegrationAnswer {
  ok: boolean;
  tookMs: number;
  /** Finds the test event in Splunk. */
  theSearch: string;
}

export type ApiRaspDeliveryCounts = Record<RaspDeliveryStatus, number>;

/** The last 24 hours of an integration, in steps that add up to its counts. */
export interface ApiRaspIntegrationSummary extends ApiRaspDeliveryCounts {
  lastDeliveredAt: string | null;
  slots: Array<ApiRaspDeliveryCounts & { start: string }>;
}

/** An event as an integration would get it, and the headers sent with it. */
export interface ApiRaspIntegrationSample {
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

/** The app's whole locale table, with the digest of the exact bytes the wrap embeds. */
export interface ApiRaspLocaleTableRow {
  version: number;
  defaultLocale: string;
  locales: Record<string, Record<string, string>>;
  sha256: string;
}

/** The action vocabulary of the policy wire: the four the device speaks. */
export type ApiRaspPolicyAction = 'LOG' | 'WARN' | 'RESTRICT' | 'TERMINATE';

/**
 * The composed-risk section of the signed policy: how the device composes its
 * current observations into one band, and the action each band escalates to.
 * A policy that carries none keeps its old behaviour, so every member but the
 * first three is optional.
 */
export interface ApiRaspRiskComposition {
  version: number;
  /** How long an observation stays current, in milliseconds. */
  freshnessMillis: number;
  families: Record<string, { weight: number; cap: number }>;
  attackedOnly?: string[];
  highRisk?: string[];
  challengeAction?: ApiRaspPolicyAction;
  restrictAction?: ApiRaspPolicyAction;
  blockAction?: ApiRaspPolicyAction;
}

export interface ApiRaspCurrentPolicy {
  version: number;
  etag: string;
  document: Record<string, unknown>;
  rolloutPercent: number;
}

/** The exact command the next publish would store. */
export interface ApiRaspPolicyPreview {
  theCommand: {
    document: Record<string, unknown> & { riskComposition?: ApiRaspRiskComposition };
    candidateSha256: string;
    expectedVersion: number;
    expectedEtag: string;
    exceptionScopes?: Record<string, string>;
  };
}

export interface ApiRaspEventDetail {
  event: Record<string, unknown>;
  theView: string;
  schemaVersion: number;
}

/**
 * ============================================================
 * THE EVAL EXPLORER
 * ============================================================
 */

export interface ApiRaspEvalRunRow {
  id: string;
  sourceKind: string;
  externalRunId: string;
  runDate: string;
  runAt: string | null;
  targetCoreCommit: string | null;
  platform: string | null;
  carrier: string | null;
  environmentCode: string | null;
  recordVerdict: string | null;
  blockedClass: string | null;
  evidenceLevel: string;
  artifactSha256: string | null;
  artifactDigestState: string | null;
  summary: string;
}

export interface ApiRaspEvalRunDetail extends ApiRaspEvalRunRow {
  sources: { path: string; sha256: string; sourceCommit: string | null }[];
  artifacts: {
    role: string;
    sha256: string | null;
    digestState: string | null;
    variant: string | null;
  }[];
  importedAt: string;
}

/** A threat the runtime detected, and which provider saw it. */
export interface ApiRaspEvalDetection {
  threatId: string;
  source: string;
}

export interface ApiRaspEvalCaseRow {
  id: string;
  sourceRowKey: string;
  scenarioId: string | null;
  leg: string;
  attackExecuted: boolean | null;
  attackLanded: boolean | null;
  detections: ApiRaspEvalDetection[];
  policyDecision: string | null;
  observedResponse: string | null;
  businessEffectCount: number | null;
  effectProbeKind: string | null;
  runnerVerdict: string;
  blockedClass: string | null;
  evidenceLabel: string;
  sourcePointer: string;
}

export interface ApiRaspEvalEvidenceRefRow {
  id: string;
  kind: string;
  sha256: string | null;
  verification: string;
  visibility: string;
  redactionState: string;
  sourcePointer: string | null;
}

export interface ApiRaspEvalCaseDetail extends ApiRaspEvalCaseRow {
  runId: string;
  environmentCode: string | null;
  note: string | null;
  interpretation: {
    prevention: 'not-prevented' | 'unproven';
    preventionNote: string;
    effectMeasured: boolean;
  };
  evidence: ApiRaspEvalEvidenceRefRow[];
}

export interface ApiRaspEvalEvidenceMetadata extends ApiRaspEvalEvidenceRefRow {
  caseId: string;
  downloadable: boolean;
  downloadState: string;
}

/** A page of rows, cursor-paged, as of one moment. */
export interface ApiRaspCursorPage<TRow> {
  items: TRow[];
  nextCursor: string | null;
  asOf: string;
}

/** One side of a compared scenario. */
export interface ApiRaspEvalCompareSide {
  id: string;
  runnerVerdict: string;
  observedResponse: string | null;
  businessEffectCount: number | null;
  detections: ApiRaspEvalDetection[];
}

export interface ApiRaspEvalCompareRow {
  baseline: ApiRaspEvalRunRow;
  candidate: ApiRaspEvalRunRow;
  matched: {
    scenarioId: string;
    baseline: ApiRaspEvalCompareSide;
    candidate: ApiRaspEvalCompareSide;
    changed: boolean;
  }[];
  comparability: { sharedScenarios: number };
  asOf: string;
}

/** The filters the eval runs list takes, named as the form names them. */
export interface ApiRaspEvalRunsFilter {
  sourceKind?: string;
  platform?: string;
  carrier?: string;
  scenarioId?: string;
  targetCoreCommit?: string;
  artifactSha256?: string;
  environmentCode?: string;
  from?: string;
  to?: string;
  limit?: number | string;
  cursor?: string;
}

/**
 * ============================================================
 * APP DETAIL, OVERVIEW, DELIVERIES AND CAPABILITIES
 * ============================================================
 */

export interface ApiRaspAppOverviewRow {
  app: {
    appId: string;
    platform: string | null;
    createdAt: string | null;

    /** How the app is protected; missing from a rasp-api older than the fields below. */
    path?: ApiRaspAppRow['path'];
  };

  /** Every build of the app, and its detections of the last seven days. */
  counts?: { builds: number; detections: number };

  /** The newest build that did not fail. */
  latestBuild: null | {
    id: string;
    status: string;
    carrier: string;
    outputSha256: string | null;
    profileRevision: number;
    provenanceState: string;
    kind?: string;
    profile?: string | null;
    createdAt?: string | null;

    /** How large the uploaded and the protected file are; null once the file is gone. */
    sourceBytes?: number | null;
    outputBytes?: number | null;
  };
  sdkReceipt: null;
  currentPolicy: null | {
    version: number;
    rolloutPercent: number;
    signed: boolean;
    servedAt: null;
  };
  licence: {
    state: string;
    operationVerdict: string;
    asOf: string;

    /** When the licence ends or ended; null when it has no end, or there is none. */
    endsAt?: string | null;
  };
  metrics: {
    acceptedDetections: number;
    uniqueInstalls: number;
    observedDeniedEffects: number | null;
    from: string;
    to: string;
    source: string;
    complete: boolean;
  };
  asOf: string;
}

export interface ApiRaspAppBuildRow {
  id: string;
  status: string;
  kind: string;
  sourceName: string;
  sourceSha256: string | null;
  outputSha256: string | null;
  profileRevision: number;
  profileRevisionHash: string | null;
  createdAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  provenanceState: string;
  profile?: string | null;
}

/** Which of an app's builds are read, and which page of them. */
export interface ApiRaspAppBuildsRequest {
  status?: RaspBuildStatus;
  limit?: number;
  offset?: number;
}

/** One page of an app's builds. */
export interface ApiRaspAppBuildsPage extends ApiRaspCursorPage<ApiRaspAppBuildRow> {
  /** How many builds match the status asked for, and how many the app has. */
  count?: number;
  total?: number;
}

/** How an app is protected, once someone chose. */
export type RaspProtectedVia = 'wrapper' | 'sdk';

/** An app's settings. */
export interface ApiRaspAppSettings {
  /** Null until someone chose; what the app has built says it until then. */
  protectedVia: RaspProtectedVia | null;
  sendEvents: boolean;
  /** Whether VPN and proxy detections are kept for one phone in ten. */
  sampleVpn: boolean;
}

/** What a protection does once it detects something; `built_in` detects nothing to respond to. */
export type RaspProtectionResponse = 'monitor' | 'soft_block' | 'hard_block' | 'built_in';

/** What a soft block does. */
export type RaspSoftBlockAction = 'warn' | 'restrict';

/** What one protection of an app does in its live policy. */
export interface ApiRaspPolicyResponseRow {
  id: string;
  name: string;
  /** The part of the product it belongs to, e.g. `device_security`. */
  module: string;
  description: string;
  response: RaspProtectionResponse;
  /** Set for a soft block alone. */
  softBlockAction: RaspSoftBlockAction | null;
  /** The screens it works on; empty for all of them. */
  screens: string[];
}

/** The responses of an app's live policy, and its version: 0 before the first. */
export interface ApiRaspPolicyResponses {
  version: number;
  items: ApiRaspPolicyResponseRow[];
}

/** What a protection should do from the next version on. */
export interface ApiRaspResponseChange {
  response: Exclude<RaspProtectionResponse, 'built_in'>;
  softBlockAction?: RaspSoftBlockAction;
}

/** What someone asked about an app's policy. */
export interface ApiRaspPolicyRequestRow {
  id: string;
  /** The strong action, e.g. `policy.publish`. */
  action: string;
  /** The version it makes once it is approved. */
  version: number | null;
  rolloutPercent: number;
  /** The version a rollback copies. */
  rollbackFrom: number | null;
  requestedAt: string;
  /** Empty for somebody who is no member. */
  requestedBy: string;
}

/** What is live of an app's policy, null before the first, and what waits for approval. */
export interface ApiRaspAppPolicy {
  policy: {
    version: number;
    status: 'active' | 'rolling_out';
    rolloutPercent: number;
    /** What the other installs run during a rollout. */
    previousVersion: number | null;
    publishedAt: string;
    publishedBy: string;
  } | null;
  waiting: ApiRaspPolicyRequestRow[];
}

/** One version of an app's policy. */
export interface ApiRaspPolicyVersionRow {
  version: number;
  status: 'active' | 'rolling_out' | 'replaced';
  rolloutPercent: number;
  rollbackFrom: number | null;
  isFirst: boolean;
  /** The protections that do something else than in the version before. */
  changed: string[];
  publishedAt: string;
  publishedBy: string;
  approvedBy: string;
}

/** A request about an app's policy, and what became of it. */
export interface ApiRaspPolicyActivityRow extends ApiRaspPolicyRequestRow {
  state: string;
  decidedBy: string;
  decidedAt: string | null;
}

/** One page of a list, and how long the whole list is. */
export interface ApiRaspCountedPage<Row> {
  items: Row[];
  count: number;
}

/** Which page of a list to read. */
export interface ApiRaspPageRequest {
  limit: number;
  offset: number;
}

/** A key a pipeline builds an app with, without the key itself. */
export interface ApiRaspAppKeyRow {
  id: string;
  name: string;
  /** Its first characters. */
  start: string;
  createdAt: string;
  /** The address of whoever made it, empty when rasp-api does not know it. */
  createdBy: string;
  lastUsedAt: string | null;
}

export interface ApiRaspOverviewRow {
  window: { from: string; to: string };
  metrics: {
    acceptedDetections: number;
    observedDeniedEffects: number | null;
    uniqueInstalls: number;
    activeInstalls: null;
    telemetryCompleteness: null;
  };
  series: { bucketStart: string; acceptedDetections: number }[];
  asOf: string;
  sourceVersions: { wire: number };
}

export interface ApiRaspDeliveryRow {
  id: string;
  eventId: number;
  /** The event's own ID, which the receiver gets too. */
  deviceEventId: string;
  detection: string;
  appId: string;
  state: 'pending' | 'delivered' | 'dead' | 'dropped';
  attempts: number;
  nextAttemptAt: string | null;
  deliveredAt: string | null;
  lastErrorClass: string;
  latencyMs: null;
  lastStatusCode: number | null;
  createdAt: string;
}

/** One delivery, and the event as it is sent. */
export interface ApiRaspDeliveryDetails {
  delivery: ApiRaspDeliveryRow;
  body: Record<string, unknown>;
}

export interface ApiRaspDeliveriesRow extends ApiRaspCursorPage<ApiRaspDeliveryRow> {
  counts: { pending: number; delivered: number; dead: number; dropped: number };
}

export interface ApiRaspCapabilityRow {
  id: string;
  platform: string | null;
  carrier: string;
  support: 'unverified';
  mode: 'detect' | 'operation-denial';
  reason: string;
  minimumCoreVersion: null;
  buildId: string | null;
  evidenceRef: { source: string; commit: string; platforms: string[]; preventedOn: string[] };
  requiresHostHook: boolean;
}

export interface ApiRaspCapabilitiesRow {
  items: ApiRaspCapabilityRow[];
  manifest: { present: boolean; reason: string };
  carrierState: 'derived' | 'unknown';
  asOf: string;
}

/** The bounds of a window, as dates the server reads; either may be left open. */
export interface ApiRaspWindow {
  from?: string;
  to?: string;
}

/**
 * ============================================================
 * LICENSING
 * ============================================================
 */

/** One entitlement of the ledger; expiry is its date, revocation its state. */
export interface ApiRaspLicenceRow {
  id: string;
  account: string;
  appId: string;
  platform: string;
  bundle: string;
  state: string;
  source: string;
  endsAt: string | null;
  epoch: number;
}

/** What granting an entitlement sends: the console route's own model. */
export interface ApiRaspLicenceGrantRequest {
  account: string;
  appId: string;
  platform: string;
  bundle: string;
  endsAt: string | null;
}

/** The licence signing keys, and the line naming their custody ladder. */
export interface ApiRaspLicenceKeyStatus {
  theKeys: { keyId: string; custody: string; created: string | null }[];
  theLadder: string;
}
