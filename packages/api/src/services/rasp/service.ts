import { isAxiosError } from 'axios';

import { apiRequest } from '@irene/api/request';

import { isAssistantAnswer, RaspAssistantContractError } from './assistant';
import { RaspEndpoints } from './endpoints';
import type { RaspDeliveryStatus } from './integrations';

import type {
  ApiRaspThreatChart,
  ApiRaspThreatDevice,
  ApiRaspThreatEvent,
  ApiRaspThreatEventDetail,
  ApiRaspThreatHealth,
  ApiRaspThreatListRequest,
  ApiRaspThreatPage,
  ApiRaspThreatPattern,
  ApiRaspThreatScope,
  ApiRaspThreatSummary,
  ApiRaspTopApp,
  ApiRaspTopDetection,
} from './threat-center';

import type {
  ApiRaspAppBuildsPage,
  ApiRaspAppBuildsRequest,
  ApiRaspAppKeyRow,
  ApiRaspAppOverviewRow,
  ApiRaspAppPolicy,
  ApiRaspApprovalDecision,
  ApiRaspApprovalRow,
  ApiRaspAppRow,
  ApiRaspAppSettings,
  ApiRaspAssistantIntent,
  ApiRaspAssistantLocale,
  ApiRaspAuditRow,
  ApiRaspBuildAccepted,
  ApiRaspBuildRow,
  ApiRaspCapabilitiesRow,
  ApiRaspCountedPage,
  ApiRaspCurrentPolicy,
  ApiRaspCursorPage,
  ApiRaspDefaultPolicy,
  ApiRaspDeliveriesRow,
  ApiRaspDeliveryDetails,
  ApiRaspEvalCaseDetail,
  ApiRaspEvalCaseRow,
  ApiRaspEvalCompareRow,
  ApiRaspEvalEvidenceMetadata,
  ApiRaspEvalRunDetail,
  ApiRaspEvalRunRow,
  ApiRaspEvalRunsFilter,
  ApiRaspEventDetail,
  ApiRaspEventsDigest,
  ApiRaspEventsPage,
  ApiRaspEventsRequest,
  ApiRaspHealthRow,
  ApiRaspInstallRow,
  ApiRaspInstallsRequest,
  ApiRaspIntegrationPatch,
  ApiRaspIntegrationRequest,
  ApiRaspIntegrationRow,
  ApiRaspIntegrationSample,
  ApiRaspIntegrationSummary,
  ApiRaspIntegrationTest,
  ApiRaspLicenceGrantRequest,
  ApiRaspLicenceKeyStatus,
  ApiRaspLicenceRow,
  ApiRaspLocaleTableRow,
  ApiRaspMeRow,
  ApiRaspMessageEntryRequest,
  ApiRaspMessageEntryRow,
  ApiRaspOverviewRow,
  ApiRaspPageRequest,
  ApiRaspPatternsPage,
  ApiRaspPolicyActivityRow,
  ApiRaspPolicyPreview,
  ApiRaspPolicyRequestRow,
  ApiRaspPolicyResponses,
  ApiRaspPolicyVersionRow,
  ApiRaspProfileRevision,
  ApiRaspProfileRow,
  ApiRaspProtectionMode,
  ApiRaspQuarantineRow,
  ApiRaspQuarantineSummary,
  ApiRaspReportPatch,
  ApiRaspReportPeriod,
  ApiRaspReportRequest,
  ApiRaspReportRow,
  ApiRaspResponseChange,
  ApiRaspRiskPage,
  ApiRaspSdkEnrollRequest,
  ApiRaspSdkIntegrationRow,
  ApiRaspSdkPublicBundle,
  ApiRaspSearchResult,
  ApiRaspSplunkCheck,
  ApiRaspTenantReadiness,
  ApiRaspThreatRow,
  ApiRaspWindow,
} from './types';

/** Query parameters before the empty ones are dropped. */
type RaspQuery = Record<string, string | number | undefined>;

/** What `uploadBuild` needs beyond the app: the binary, and how to protect it. */
interface RaspBuildUpload {
  file: File;
  profile?: ApiRaspProfileRevision | null;
  protectionMode?: ApiRaspProtectionMode;
  idempotencyKey?: string;
}

/** The two shapes a build upload answers with: queued, or the whole build at once. */
type RaspBuildUploadAnswer = ApiRaspBuildAccepted | { build: ApiRaspBuildRow };

/**
 * Drops the parameters left unset or empty, as the console's forms leave them,
 * so the server reads an absent filter rather than an empty one.
 *
 * @param query - The parameters, some of them unset.
 * @returns Those with a value.
 */
function _withoutEmpty(query: RaspQuery) {
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== '')
  );
}

/**
 * Reads back the JSON body of a refusal that a blob request received as a
 * blob, so the refusal's reason reaches the page as it does for any other
 * call. A body that is not JSON stays as it came.
 *
 * @param error - Whatever the request rejected with.
 * @returns The same error, its body parsed when it was a JSON blob.
 */
async function _withRefusalBodyRead(error: unknown) {
  const response = isAxiosError(error) ? error.response : undefined;

  if (response?.data instanceof Blob) {
    try {
      response.data = JSON.parse(await response.data.text());
    } catch {
      /* Not JSON: the page falls back to the client's message, as for any other body. */
    }
  }

  return error;
}

/**
 * The window parameters, named as the server reads them: `from` is a keyword
 * in Python, so the server takes `from_`.
 *
 * @param window - The bounds; either may be left open.
 * @returns The query parameters.
 */
function _windowParams({ from, to }: ApiRaspWindow) {
  return _withoutEmpty({ from_: from, to });
}

/**
 * Talks to the RASP console of one organization, through mycroft's pass-through
 * to rasp-api. Every call names the organization, since mycroft reads the
 * member's role in it and forwards it as rasp-api's tenant.
 */
export default class RaspService {
  /**
   * ============================================================
   * MEMBER AND TENANT
   * ============================================================
   */

  /**
   * Fetches the signed-in member as rasp-api sees them.
   *
   * @param organizationId - The organization whose console it is.
   * @returns Their tenant, role and scopes.
   */
  public static readonly getMe = (organizationId: number | string) =>
    apiRequest.get<ApiRaspMeRow>(RaspEndpoints.me(organizationId));

  /**
   * Fetches whether the organization is ready to protect apps.
   *
   * @param organizationId - The organization whose console it is.
   * @returns Its state, and whether its signing key exists.
   */
  public static readonly getTenantReadiness = (organizationId: number | string) =>
    apiRequest.get<ApiRaspTenantReadiness>(RaspEndpoints.tenantReadiness(organizationId));

  /**
   * Fetches the profile newly enrolled apps start on.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The profile and its pinned revision, or null when none is chosen.
   */
  public static readonly getDefaultPolicy = (organizationId: number | string) =>
    apiRequest.get<{ default: ApiRaspDefaultPolicy | null }>(
      RaspEndpoints.tenantDefaultPolicy(organizationId)
    );

  /**
   * Chooses the profile newly enrolled apps start on.
   *
   * @param organizationId - The organization whose console it is.
   * @param profileId - The profile.
   * @param revision - The revision of it to pin.
   * @returns The chosen default.
   */
  public static readonly setDefaultPolicy = (
    organizationId: number | string,
    profileId: string,
    revision: number
  ) =>
    apiRequest.put<{ default: ApiRaspDefaultPolicy }>(
      RaspEndpoints.tenantDefaultPolicy(organizationId),
      { profileId, revision }
    );

  /**
   * ============================================================
   * SDK ONBOARDING
   * ============================================================
   */

  /**
   * Fetches the apps enrolled through the SDK build plugin.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The enrollments.
   */
  public static readonly getSdkIntegrations = (organizationId: number | string) =>
    apiRequest.get<{ integrations: ApiRaspSdkIntegrationRow[] }>(
      RaspEndpoints.sdkEnrollments(organizationId)
    );

  /**
   * Enrolls an app for the SDK build plugin, bound to its release certificate.
   *
   * @param organizationId - The organization whose console it is.
   * @param body - The app, its platform, its certificate and its release digest.
   * @returns The enrollment.
   */
  public static readonly enrollSdk = (
    organizationId: number | string,
    body: ApiRaspSdkEnrollRequest
  ) =>
    apiRequest.post<{ integration: ApiRaspSdkIntegrationRow }>(
      RaspEndpoints.sdkEnrollments(organizationId),
      body
    );

  /**
   * Fetches the public bundle the SDK build plugin embeds for one enrollment.
   *
   * @param organizationId - The organization whose console it is.
   * @param enrollmentId - The enrollment.
   * @returns The bundle.
   */
  public static readonly getSdkBundle = (organizationId: number | string, enrollmentId: string) =>
    apiRequest.get<ApiRaspSdkPublicBundle>(
      RaspEndpoints.sdkEnrollmentBundle(organizationId, enrollmentId)
    );

  /**
   * ============================================================
   * ASSISTANT
   * ============================================================
   */

  /**
   * Asks the assistant one of its fixed questions.
   *
   * The eval question reads the imported evals over the last 30 complete days;
   * every other reads production events over the last 24 complete hours.
   *
   * @param organizationId - The organization whose console it is.
   * @param intent - The question.
   * @param locale - The language to answer in.
   * @returns The answer; rejects with `RaspAssistantContractError` when it is not self-consistent.
   */
  public static readonly askAssistant = async (
    organizationId: number | string,
    intent: ApiRaspAssistantIntent,
    locale: ApiRaspAssistantLocale
  ) => {
    const isProduction = intent !== 'eval_evidence_mix';

    const answer = await apiRequest.post<unknown>(
      RaspEndpoints.assistantAsk(organizationId, isProduction ? 'production' : 'evals'),
      {
        intent,
        windowPreset: isProduction ? 'last_24_complete_hours' : 'last_30_complete_days',
        locale,
      }
    );

    if (!isAssistantAnswer(answer)) {
      throw new RaspAssistantContractError();
    }

    return answer;
  };

  /**
   * ============================================================
   * APPS, INSTALLS AND EVENTS
   * ============================================================
   */

  /**
   * Fetches the organization's apps.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The apps, and whether each was wrapped or built with the SDK.
   */
  public static readonly getApps = (organizationId: number | string) =>
    apiRequest.get<{ apps: ApiRaspAppRow[] }>(RaspEndpoints.apps(organizationId));

  /**
   * Fetches a page of installs.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - The state and app to narrow to, and the page.
   * @returns The installs, and the total.
   */
  public static readonly getInstalls = (
    organizationId: number | string,
    params: ApiRaspInstallsRequest = {}
  ) =>
    apiRequest.get<{ installs?: ApiRaspInstallRow[]; total?: number }>(
      RaspEndpoints.installs(organizationId),
      { params: _withoutEmpty({ ...params }) }
    );

  /**
   * Asks to revoke one install. A second operator decides it before the
   * install's state changes.
   *
   * @param organizationId - The organization whose console it is.
   * @param installId - The install row's primary key.
   * @returns The approval opened.
   */
  public static readonly revokeInstall = (organizationId: number | string, installId: string) =>
    apiRequest.post<{ approval: ApiRaspApprovalRow }>(
      RaspEndpoints.installRevokeRequest(organizationId, installId),
      {}
    );

  /**
   * Asks to restore one revoked install, decided as a revocation is.
   *
   * @param organizationId - The organization whose console it is.
   * @param installId - The install row's primary key.
   * @returns The approval opened.
   */
  public static readonly restoreInstall = (organizationId: number | string, installId: string) =>
    apiRequest.post<{ approval: ApiRaspApprovalRow }>(
      RaspEndpoints.installRestoreRequest(organizationId, installId),
      {}
    );

  /**
   * Fetches each install's risk score, and the formula behind it.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The scores and the formula.
   */
  public static readonly getRisk = (organizationId: number | string) =>
    apiRequest.get<ApiRaspRiskPage>(RaspEndpoints.installsRisk(organizationId));

  /**
   * Fetches the figures of Threat Center, and those of the period before.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The figures.
   */
  public static readonly getThreatSummary = (
    organizationId: number | string,
    params: ApiRaspThreatScope = {}
  ) =>
    apiRequest.get<ApiRaspThreatSummary>(RaspEndpoints.threatCenter(organizationId, 'summary'), {
      params: _withoutEmpty({ ...params }),
    });

  /**
   * Fetches the detections by severity, per hour of a day or per day.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The bars, and the policies published among them.
   */
  public static readonly getThreatChart = (
    organizationId: number | string,
    params: ApiRaspThreatScope = {}
  ) =>
    apiRequest.get<ApiRaspThreatChart>(RaspEndpoints.threatCenter(organizationId, 'chart'), {
      params: _withoutEmpty({ ...params }),
    });

  /**
   * Fetches the detections seen most.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The detections, most seen first.
   */
  public static readonly getTopDetections = (
    organizationId: number | string,
    params: ApiRaspThreatScope = {}
  ) =>
    apiRequest.get<{ results: ApiRaspTopDetection[] }>(
      RaspEndpoints.threatCenter(organizationId, 'top-detections'),
      {
        params: _withoutEmpty({ ...params }),
      }
    );

  /**
   * Fetches the apps, or their versions, with the most detections.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The apps, most detections first.
   */
  public static readonly getTopApps = (
    organizationId: number | string,
    params: ApiRaspThreatScope & { by?: 'app' | 'version' } = {}
  ) =>
    apiRequest.get<{ results: ApiRaspTopApp[] }>(
      RaspEndpoints.threatCenter(organizationId, 'top-apps'),
      {
        params: _withoutEmpty({ ...params }),
      }
    );

  /**
   * Fetches the detections that rose in the last 24 hours.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The patterns, most severe first.
   */
  public static readonly getThreatPatterns = (
    organizationId: number | string,
    params: ApiRaspThreatScope = {}
  ) =>
    apiRequest.get<{ results: ApiRaspThreatPattern[] }>(
      RaspEndpoints.threatCenter(organizationId, 'patterns'),
      {
        params: _withoutEmpty({ ...params }),
      }
    );

  /**
   * Fetches how the installs did in the last 24 hours.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The figures.
   */
  public static readonly getThreatHealth = (
    organizationId: number | string,
    params: ApiRaspThreatScope = {}
  ) =>
    apiRequest.get<ApiRaspThreatHealth>(RaspEndpoints.threatCenter(organizationId, 'health'), {
      params: _withoutEmpty({ ...params }),
    });

  /**
   * Fetches a page of events, newest first.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The page, and how many events match.
   */
  public static readonly getThreatEvents = (
    organizationId: number | string,
    params: ApiRaspThreatListRequest = {}
  ) =>
    apiRequest.get<ApiRaspThreatPage<ApiRaspThreatEvent>>(
      RaspEndpoints.threatCenter(organizationId, 'events'),
      {
        params: _withoutEmpty({ ...params }),
      }
    );

  /**
   * Fetches a page of devices, highest risk first.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - What to narrow it by; an empty value narrows nothing.
   * @returns The page, and how many devices match.
   */
  public static readonly getThreatDevices = (
    organizationId: number | string,
    params: ApiRaspThreatListRequest = {}
  ) =>
    apiRequest.get<ApiRaspThreatPage<ApiRaspThreatDevice>>(
      RaspEndpoints.threatCenter(organizationId, 'devices'),
      {
        params: _withoutEmpty({ ...params }),
      }
    );

  /**
   * Fetches one event.
   *
   * @param organizationId - The organization whose console it is.
   * @param id - The event's `id`, as the list gave it.
   * @returns The event.
   */
  public static readonly getThreatEvent = (organizationId: number | string, id: string) =>
    apiRequest.get<ApiRaspThreatEventDetail>(
      RaspEndpoints.threatCenter(organizationId, 'events', id)
    );

  /**
   * Fetches one device.
   *
   * @param organizationId - The organization whose console it is.
   * @param id - The device's `id`, as the list gave it.
   * @returns The device.
   */
  public static readonly getThreatDevice = (organizationId: number | string, id: string) =>
    apiRequest.get<ApiRaspThreatDevice>(RaspEndpoints.threatCenter(organizationId, 'devices', id));

  /**
   * Fetches a page of events, newest first.
   *
   * @param organizationId - The organization whose console it is.
   * @param params - The filters, and the cursor of the page.
   * @returns The events, the total and the next cursor.
   */
  public static readonly getEvents = (
    organizationId: number | string,
    params: ApiRaspEventsRequest = {}
  ) =>
    apiRequest.get<ApiRaspEventsPage>(RaspEndpoints.events(organizationId), {
      params: _withoutEmpty({ ...params }),
    });

  /**
   * Fetches the last day's detections, in total and per app.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The digest.
   */
  public static readonly getEventsDigest = (organizationId: number | string) =>
    apiRequest.get<ApiRaspEventsDigest>(RaspEndpoints.eventsDigest(organizationId));

  /**
   * Fetches one event, by the id it carried on the wire.
   *
   * @param organizationId - The organization whose console it is.
   * @param eventId - The event's wire id.
   * @returns The event.
   */
  public static readonly getEvent = (organizationId: number | string, eventId: string) =>
    apiRequest.get<ApiRaspEventDetail>(RaspEndpoints.event(organizationId, eventId));

  /**
   * Fetches how many reports were quarantined, by reason and by app.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The summary.
   */
  public static readonly getQuarantineSummary = (organizationId: number | string) =>
    apiRequest.get<ApiRaspQuarantineSummary>(RaspEndpoints.quarantineSummary(organizationId));

  /**
   * Fetches the latest quarantined reports.
   *
   * @param organizationId - The organization whose console it is.
   * @param limit - How many.
   * @returns The reports.
   */
  public static readonly getQuarantine = (organizationId: number | string, limit = 50) =>
    apiRequest.get<{ rows: ApiRaspQuarantineRow[] }>(RaspEndpoints.quarantine(organizationId), {
      params: { limit },
    });

  /**
   * Fetches the latest entries of the audit trail.
   *
   * @param organizationId - The organization whose console it is.
   * @param limit - How many.
   * @returns The entries, and the total.
   */
  public static readonly getAudit = (organizationId: number | string, limit = 50) =>
    apiRequest.get<{ entries?: ApiRaspAuditRow[]; total?: number }>(
      RaspEndpoints.audit(organizationId),
      { params: { limit } }
    );

  /**
   * Fetches the threat catalog the runtime knows.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The threats.
   */
  public static readonly getThreats = (organizationId: number | string) =>
    apiRequest.get<{ threats: ApiRaspThreatRow[] }>(RaspEndpoints.threats(organizationId));

  /**
   * ============================================================
   * THE CONTROL LOOP
   * ============================================================
   */

  /**
   * Fetches the approvals waiting for a decision, and those already decided.
   *
   * @param organizationId - The organization whose console it is.
   * @returns Both lists.
   */
  public static readonly getApprovals = (organizationId: number | string) =>
    apiRequest.get<{ pending: ApiRaspApprovalRow[]; decided: ApiRaspApprovalRow[] }>(
      RaspEndpoints.approvals(organizationId)
    );

  /**
   * Approves or rejects one approval. An approved publish executes at once.
   *
   * @param organizationId - The organization whose console it is.
   * @param approvalId - The approval.
   * @param approve - Whether to approve it.
   * @returns The decided approval, and what it executed.
   */
  public static readonly decideApproval = (
    organizationId: number | string,
    approvalId: string,
    approve: boolean
  ) =>
    apiRequest.post<ApiRaspApprovalDecision>(
      RaspEndpoints.approvalDecide(organizationId, approvalId),
      { approve }
    );

  /**
   * Asks to publish a policy for one app, which a second operator decides.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param document - The policy document.
   * @param rolloutPercent - The share of installs it reaches.
   * @returns The approval opened.
   */
  public static readonly requestPublish = (
    organizationId: number | string,
    appId: string,
    document: Record<string, unknown>,
    rolloutPercent = 100
  ) =>
    apiRequest.post<{ approval: ApiRaspApprovalRow }>(
      RaspEndpoints.policyPublishRequest(organizationId, appId),
      { appId, document, rolloutPercent }
    );

  /**
   * Fetches the protection profiles.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The profiles.
   */
  public static readonly getProfiles = (organizationId: number | string) =>
    apiRequest.get<{ profiles: ApiRaspProfileRow[] }>(RaspEndpoints.profiles(organizationId));

  /**
   * Creates a protection profile.
   *
   * @param organizationId - The organization whose console it is.
   * @param body - The profile's fields.
   * @returns The profile.
   */
  public static readonly createProfile = (
    organizationId: number | string,
    body: Partial<ApiRaspProfileRow>
  ) =>
    apiRequest.post<{ profile: ApiRaspProfileRow }>(RaspEndpoints.profiles(organizationId), body);

  /**
   * Fetches the messages an app shows on the device.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The messages.
   */
  public static readonly getMessages = (organizationId: number | string, appId: string) =>
    apiRequest.get<{ entries: ApiRaspMessageEntryRow[] }>(
      RaspEndpoints.messages(organizationId, appId)
    );

  /**
   * Sets one message an app shows on the device.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param entry - The language, key and text.
   * @returns The message.
   */
  public static readonly putMessage = (
    organizationId: number | string,
    appId: string,
    entry: ApiRaspMessageEntryRequest
  ) =>
    apiRequest.put<{ entry: ApiRaspMessageEntryRow }>(
      RaspEndpoints.messages(organizationId, appId),
      entry
    );

  /**
   * Removes one message an app shows on the device.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param language - The message's language.
   * @param key - The message's key.
   */
  public static readonly deleteMessage = (
    organizationId: number | string,
    appId: string,
    language: string,
    key: string
  ) =>
    apiRequest.delete<{ ok: boolean }>(RaspEndpoints.message(organizationId, appId, language, key));

  /**
   * ============================================================
   * POLICY, MESSAGES AND THE DERIVED LAYER
   * ============================================================
   */

  /**
   * Fetches the app's current policy, whole, so a draft keeps what it does not touch.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The document, its version, its ETag and its rollout.
   */
  public static readonly getCurrentPolicy = (organizationId: number | string, appId: string) =>
    apiRequest.get<ApiRaspCurrentPolicy>(RaspEndpoints.policyCurrent(organizationId, appId));

  /**
   * Previews the next publish: the exact command it would store, without storing it.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param document - The draft.
   * @param expectedVersion - The version the draft was made from.
   * @param expectedEtag - The ETag the draft was made from.
   * @returns The completed command.
   */
  public static readonly previewPolicy = (
    organizationId: number | string,
    appId: string,
    document: Record<string, unknown>,
    expectedVersion = 0,
    expectedEtag = ''
  ) =>
    apiRequest.post<ApiRaspPolicyPreview>(RaspEndpoints.policyPreview(organizationId, appId), {
      document,
      expectedVersion,
      expectedEtag,
    });

  /**
   * Fetches the app's whole locale table, as the wrap embeds it.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The table, and the digest of its bytes.
   */
  public static readonly getLocaleTable = (organizationId: number | string, appId: string) =>
    apiRequest.get<ApiRaspLocaleTableRow>(RaspEndpoints.messagesTable(organizationId, appId));

  /**
   * Fetches recurring attack patterns.
   *
   * @param organizationId - The organization whose console it is.
   * @param windowHours - How many hours back to look.
   * @returns The patterns, and how they were labelled.
   */
  public static readonly getPatterns = (organizationId: number | string, windowHours = 24) =>
    apiRequest.get<ApiRaspPatternsPage>(RaspEndpoints.patterns(organizationId), {
      params: { window: windowHours },
    });

  /**
   * Fetches how many installs report, and how many have gone silent.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The health figures.
   */
  public static readonly getHealth = (organizationId: number | string) =>
    apiRequest.get<ApiRaspHealthRow>(RaspEndpoints.health(organizationId));

  /**
   * Searches apps, installs, events and threats at once.
   *
   * @param organizationId - The organization whose console it is.
   * @param query - What to look for.
   * @returns The matches, grouped.
   */
  public static readonly search = (organizationId: number | string, query: string) =>
    apiRequest.get<ApiRaspSearchResult>(RaspEndpoints.search(organizationId), {
      params: { q: query },
    });

  /**
   * ============================================================
   * REPORTS AND INTEGRATIONS
   * ============================================================
   */

  /**
   * Fetches the scheduled reports.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The reports.
   */
  public static readonly getReports = (organizationId: number | string) =>
    apiRequest.get<{ reports: ApiRaspReportRow[] }>(RaspEndpoints.reports(organizationId));

  /**
   * Fetches one report.
   *
   * @param organizationId - The organization whose console it is.
   * @param reportId - The report.
   * @returns The report.
   */
  public static readonly getReport = (organizationId: number | string, reportId: string) =>
    apiRequest.get<{ report: ApiRaspReportRow }>(RaspEndpoints.report(organizationId, reportId));

  /**
   * Schedules a report.
   *
   * @param organizationId - The organization whose console it is.
   * @param body - Its name, apps, schedule and recipients.
   * @returns The report.
   */
  public static readonly createReport = (
    organizationId: number | string,
    body: ApiRaspReportRequest
  ) => apiRequest.post<{ report: ApiRaspReportRow }>(RaspEndpoints.reports(organizationId), body);

  /**
   * Changes a report. It is refused when someone else changed it meanwhile.
   *
   * @param organizationId - The organization whose console it is.
   * @param reportId - The report.
   * @param body - What changes, and the revision the change was made on.
   * @returns The report.
   */
  public static readonly updateReport = (
    organizationId: number | string,
    reportId: string,
    body: ApiRaspReportPatch
  ) =>
    apiRequest.patch<{ report: ApiRaspReportRow }>(
      RaspEndpoints.report(organizationId, reportId),
      body
    );

  /**
   * Pauses a report, resumes it, or brings a deleted one back.
   *
   * @param organizationId - The organization whose console it is.
   * @param reportId - The report.
   * @param action - What to do.
   * @returns The report.
   */
  public static readonly actOnReport = (
    organizationId: number | string,
    reportId: string,
    action: 'pause' | 'resume' | 'restore'
  ) =>
    apiRequest.post<{ report: ApiRaspReportRow }>(
      RaspEndpoints.reportAction(organizationId, reportId, action)
    );

  /**
   * Deletes a report, which can be brought back for 30 days.
   *
   * @param organizationId - The organization whose console it is.
   * @param reportId - The report.
   */
  public static readonly deleteReport = (organizationId: number | string, reportId: string) =>
    apiRequest.delete<{ ok: boolean }>(RaspEndpoints.report(organizationId, reportId));

  /**
   * Fetches what a report says about the latest period that ended.
   *
   * @param organizationId - The organization whose console it is.
   * @param reportId - The report.
   * @returns The period and its figures.
   */
  public static readonly getReportPeriod = (organizationId: number | string, reportId: string) =>
    apiRequest.get<ApiRaspReportPeriod>(RaspEndpoints.reportPeriod(organizationId, reportId));

  /**
   * Fetches the latest period of a report as a CSV file.
   *
   * Read through the client rather than linked, since mycroft takes the
   * member's credential from a header an anchor cannot send. A refusal
   * arrives as a blob too, so its JSON body is read back before the request
   * rejects: the page can then name the refusal's reason.
   *
   * @param organizationId - The organization whose console it is.
   * @param reportId - The report.
   * @returns The file.
   */
  public static readonly downloadReport = async (
    organizationId: number | string,
    reportId: string
  ) => {
    try {
      return await apiRequest.get<Blob>(RaspEndpoints.reportDownload(organizationId, reportId), {
        responseType: 'blob',
      });
    } catch (error) {
      throw await _withRefusalBodyRead(error);
    }
  };

  /**
   * Fetches where events go besides the console.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The integrations.
   */
  public static readonly getIntegrations = (organizationId: number | string) =>
    apiRequest.get<{ integrations: ApiRaspIntegrationRow[] }>(
      RaspEndpoints.integrations(organizationId)
    );

  /**
   * Adds an integration.
   *
   * @param organizationId - The organization whose console it is.
   * @param body - Its kind, name, address, secret and filters.
   * @returns The integration, and the signing secret when one was made. No later answer holds it.
   */
  public static readonly createIntegration = (
    organizationId: number | string,
    body: ApiRaspIntegrationRequest
  ) =>
    apiRequest.post<{ integration: ApiRaspIntegrationRow; secret?: string }>(
      RaspEndpoints.integrations(organizationId),
      body
    );

  /**
   * Asks Splunk whether it takes a token. Nothing is saved.
   *
   * @param organizationId - The organization whose console it is.
   * @param body - Splunk's address and the token.
   * @returns Whether it does, and how it answered.
   */
  public static readonly checkSplunk = (
    organizationId: number | string,
    body: { url: string; token: string }
  ) => apiRequest.post<ApiRaspSplunkCheck>(RaspEndpoints.splunkCheck(organizationId), body);

  /**
   * Changes an integration. It is refused when someone else changed it meanwhile.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @param body - What changes, and the revision the change was made on.
   * @returns The integration.
   */
  public static readonly updateIntegration = (
    organizationId: number | string,
    integrationId: string,
    body: ApiRaspIntegrationPatch
  ) =>
    apiRequest.patch<{ integration: ApiRaspIntegrationRow }>(
      RaspEndpoints.integration(organizationId, integrationId),
      body
    );

  /**
   * Pauses an integration, or resumes it.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @param action - What to do.
   * @returns The integration.
   */
  public static readonly actOnIntegration = (
    organizationId: number | string,
    integrationId: string,
    action: 'pause' | 'resume'
  ) =>
    apiRequest.post<{ integration: ApiRaspIntegrationRow }>(
      RaspEndpoints.integrationAction(organizationId, integrationId, action)
    );

  /**
   * Sends an integration a test event, once.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @returns How the receiver answered.
   */
  public static readonly testIntegration = (
    organizationId: number | string,
    integrationId: string
  ) =>
    apiRequest.post<ApiRaspIntegrationTest>(
      RaspEndpoints.integrationAction(organizationId, integrationId, 'test')
    );

  /**
   * Gives a webhook a new signing secret. The old one stops working.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @returns The integration and the secret. No later answer holds it.
   */
  public static readonly rotateIntegrationSecret = (
    organizationId: number | string,
    integrationId: string
  ) =>
    apiRequest.post<{ integration: ApiRaspIntegrationRow; secret: string }>(
      RaspEndpoints.integrationAction(organizationId, integrationId, 'rotate-secret')
    );

  /**
   * Removes an integration.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   */
  public static readonly deleteIntegration = (
    organizationId: number | string,
    integrationId: string
  ) => apiRequest.delete<{ ok: boolean }>(RaspEndpoints.integration(organizationId, integrationId));

  /**
   * Fetches what became of an integration's events in the last 24 hours.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @returns The counts, and each count in steps of two hours.
   */
  public static readonly getIntegrationSummary = (
    organizationId: number | string,
    integrationId: string
  ) =>
    apiRequest.get<ApiRaspIntegrationSummary>(
      RaspEndpoints.integrationSummary(organizationId, integrationId)
    );

  /**
   * Fetches a made-up event as an integration would get it.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @returns The headers and the body.
   */
  public static readonly getIntegrationSample = (
    organizationId: number | string,
    integrationId: string
  ) =>
    apiRequest.get<ApiRaspIntegrationSample>(
      RaspEndpoints.integrationSample(organizationId, integrationId)
    );

  /**
   * Fetches a page of an integration's deliveries, newest first.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @param page.status - The status to narrow to, every one without it.
   * @param page.limit - The page size.
   * @param page.offset - How many deliveries come before the page.
   * @returns The deliveries, and the count in each state whatever the status asked for.
   */
  public static readonly getDeliveries = (
    organizationId: number | string,
    integrationId: string,
    { status, limit, offset }: { status?: RaspDeliveryStatus; limit: number; offset: number }
  ) =>
    apiRequest.get<ApiRaspDeliveriesRow>(
      RaspEndpoints.integrationDeliveries(organizationId, integrationId),
      {
        params: _withoutEmpty({
          state: status === 'waiting' ? 'pending' : status,
          limit,
          offset,
        }),
      }
    );

  /**
   * Fetches one delivery.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @param deliveryId - The delivery.
   * @returns The delivery, and the event as it is sent.
   */
  public static readonly getDelivery = (
    organizationId: number | string,
    integrationId: string,
    deliveryId: string
  ) =>
    apiRequest.get<ApiRaspDeliveryDetails>(
      RaspEndpoints.integrationDelivery(organizationId, integrationId, deliveryId)
    );

  /**
   * Sends one failed event again.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @param deliveryId - Its delivery.
   */
  public static readonly resendDelivery = (
    organizationId: number | string,
    integrationId: string,
    deliveryId: string
  ) =>
    apiRequest.post<unknown>(
      RaspEndpoints.integrationReplay(organizationId, integrationId, deliveryId)
    );

  /**
   * Sends every failed event of an integration again, as far as its queue has room.
   *
   * @param organizationId - The organization whose console it is.
   * @param integrationId - The integration.
   * @returns How many will be sent.
   */
  public static readonly resendFailedDeliveries = (
    organizationId: number | string,
    integrationId: string
  ) =>
    apiRequest.post<{ count: number }>(
      RaspEndpoints.integrationAction(organizationId, integrationId, 'resend-failed')
    );

  /**
   * ============================================================
   * THE PROTECT FLOW AND APP DETAIL
   * ============================================================
   */

  /**
   * Uploads a finished binary to wrap.
   *
   * With an idempotency key the server queues the build and answers at once;
   * the same key for the same file and profile opens the same build again
   * rather than a second one. Without one it answers the whole build.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param upload - The binary, the profile revision to pin, the mode and the key.
   * @returns The build's id and status, whichever way the server answered.
   */
  public static readonly uploadBuild = async (
    organizationId: number | string,
    appId: string,
    { file, profile = null, protectionMode = 'monitor', idempotencyKey = '' }: RaspBuildUpload
  ): Promise<ApiRaspBuildAccepted> => {
    const form = new FormData();
    form.append('binary', file);
    form.append('protectionMode', protectionMode);

    if (profile) {
      form.append('profileId', profile.id);
      form.append('revision', String(profile.revision));
    }

    const answer = await apiRequest.post<RaspBuildUploadAnswer>(
      RaspEndpoints.appBuilds(organizationId, appId),
      form,
      {
        headers: idempotencyKey
          ? { 'X-Idempotency-Key': idempotencyKey, Prefer: 'respond-async' }
          : {},
      }
    );

    if ('build' in answer) {
      return { buildId: answer.build.id, status: answer.build.status };
    }

    return { buildId: answer.buildId, status: answer.status };
  };

  /**
   * Fetches one build.
   *
   * @param organizationId - The organization whose console it is.
   * @param buildId - The build.
   * @returns The build, with its stages.
   */
  public static readonly getBuild = (organizationId: number | string, buildId: string) =>
    apiRequest.get<{ build: ApiRaspBuildRow }>(RaspEndpoints.build(organizationId, buildId));

  /**
   * Downloads the wrapped binary a finished build produced.
   *
   * Read through the client rather than linked, since mycroft takes the
   * member's credential from a header an anchor cannot send. A refusal
   * arrives as a blob too, so its JSON body is read back before the request
   * rejects: the page can then name the refusal's reason.
   *
   * @param organizationId - The organization whose console it is.
   * @param buildId - The build.
   * @returns The binary.
   */
  public static readonly downloadBuildArtefact = async (
    organizationId: number | string,
    buildId: string
  ) => {
    try {
      return await apiRequest.get<Blob>(RaspEndpoints.buildArtefact(organizationId, buildId), {
        responseType: 'blob',
      });
    } catch (error) {
      throw await _withRefusalBodyRead(error);
    }
  };

  /**
   * Fetches an app's latest build, policy, licence and window of events, joined.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param window - The window of events, which the server bounds to 30 days.
   * @returns The overview.
   */
  public static readonly getAppOverview = (
    organizationId: number | string,
    appId: string,
    window: ApiRaspWindow = {}
  ) =>
    apiRequest.get<ApiRaspAppOverviewRow>(RaspEndpoints.appOverview(organizationId, appId), {
      params: _windowParams(window),
    });

  /**
   * Fetches a page of an app's wrap jobs, newest first.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param request - The state the builds are in, and the page.
   * @returns The builds, and how many there are.
   */
  public static readonly getAppBuilds = (
    organizationId: number | string,
    appId: string,
    { status, limit, offset }: ApiRaspAppBuildsRequest = {}
  ) =>
    apiRequest.get<ApiRaspAppBuildsPage>(RaspEndpoints.appBuilds(organizationId, appId), {
      params: _withoutEmpty({ status, limit, offset }),
    });

  /**
   * Fetches an app's settings.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The settings.
   */
  public static readonly getAppSettings = (organizationId: number | string, appId: string) =>
    apiRequest.get<{ settings: ApiRaspAppSettings }>(
      RaspEndpoints.appSettings(organizationId, appId)
    );

  /**
   * Changes an app's settings, at once.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param changes - Only what changes.
   * @returns The settings after it.
   */
  public static readonly updateAppSettings = (
    organizationId: number | string,
    appId: string,
    changes: Partial<ApiRaspAppSettings>
  ) =>
    apiRequest.patch<{ settings: ApiRaspAppSettings }>(
      RaspEndpoints.appSettings(organizationId, appId),
      changes
    );

  /**
   * Fetches what is live of an app's policy, and what waits for approval.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The live version, null before the first, and the requests.
   */
  public static readonly getAppPolicy = (organizationId: number | string, appId: string) =>
    apiRequest.get<ApiRaspAppPolicy>(RaspEndpoints.appPolicy(organizationId, appId));

  /**
   * Fetches what each protection of an app does in its live policy.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The responses, and the version they are of.
   */
  public static readonly getPolicyResponses = (organizationId: number | string, appId: string) =>
    apiRequest.get<ApiRaspPolicyResponses>(RaspEndpoints.appPolicyResponses(organizationId, appId));

  /**
   * Fetches a page of the versions of an app's policy.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param request - Which page.
   * @returns The versions, newest first.
   */
  public static readonly getPolicyVersions = (
    organizationId: number | string,
    appId: string,
    request: ApiRaspPageRequest
  ) =>
    apiRequest.get<ApiRaspCountedPage<ApiRaspPolicyVersionRow>>(
      RaspEndpoints.appPolicyVersions(organizationId, appId),
      { params: request }
    );

  /**
   * Fetches a page of what was asked about an app's policy.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param request - Which page.
   * @returns The requests, newest first.
   */
  public static readonly getPolicyActivity = (
    organizationId: number | string,
    appId: string,
    request: ApiRaspPageRequest
  ) =>
    apiRequest.get<ApiRaspCountedPage<ApiRaspPolicyActivityRow>>(
      RaspEndpoints.appPolicyActivity(organizationId, appId),
      { params: request }
    );

  /**
   * Asks for a version in which some protections respond otherwise.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param fromVersion - The version the changes are made to, 0 for none.
   * @param changes - Only what changes, by protection.
   * @returns The request, which someone else has to approve.
   */
  public static readonly publishPolicyResponses = (
    organizationId: number | string,
    appId: string,
    fromVersion: number,
    changes: Record<string, ApiRaspResponseChange>
  ) =>
    apiRequest.post<{ request: ApiRaspPolicyRequestRow }>(
      RaspEndpoints.appPolicyPublish(organizationId, appId),
      { fromVersion, changes }
    );

  /**
   * Asks for the live policy on more installs.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param fromVersion - The live version.
   * @param toPercent - The share of the installs it should reach.
   * @returns The request, which someone else has to approve.
   */
  public static readonly rollOutPolicy = (
    organizationId: number | string,
    appId: string,
    fromVersion: number,
    toPercent: number
  ) =>
    apiRequest.post<{ request: ApiRaspPolicyRequestRow }>(
      RaspEndpoints.appPolicyRollout(organizationId, appId),
      { fromVersion, toPercent }
    );

  /**
   * Asks for the settings of an earlier version, as a new one for every install.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param version - The version whose settings to use.
   * @returns The approval it opened.
   */
  public static readonly rollBackPolicy = (
    organizationId: number | string,
    appId: string,
    version: number
  ) =>
    apiRequest.post<{ approval: ApiRaspApprovalRow }>(
      RaspEndpoints.appPolicyRollback(organizationId, appId),
      { version }
    );

  /**
   * Fetches the API keys of an app that work.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @returns The keys, newest first.
   */
  public static readonly getAppKeys = (organizationId: number | string, appId: string) =>
    apiRequest.get<{ keys: ApiRaspAppKeyRow[] }>(RaspEndpoints.appKeys(organizationId, appId));

  /**
   * Makes an API key for an app's pipeline.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param name - What people call it.
   * @returns The key's row, and the key itself. No later answer holds it.
   */
  public static readonly createAppKey = (
    organizationId: number | string,
    appId: string,
    name: string
  ) =>
    apiRequest.post<{ key: ApiRaspAppKeyRow; secret: string }>(
      RaspEndpoints.appKeys(organizationId, appId),
      { name }
    );

  /**
   * Revokes an API key. Its next request is refused.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param keyId - The key.
   */
  public static readonly revokeAppKey = (
    organizationId: number | string,
    appId: string,
    keyId: string
  ) => apiRequest.delete<{ revoked: string }>(RaspEndpoints.appKey(organizationId, appId, keyId));

  /**
   * Fetches an app's capability catalog, or one build's.
   *
   * @param organizationId - The organization whose console it is.
   * @param appId - The app.
   * @param buildId - The build, or the app's catalog when empty.
   * @returns The catalog.
   */
  public static readonly getCapabilities = (
    organizationId: number | string,
    appId: string,
    buildId = ''
  ) =>
    apiRequest.get<ApiRaspCapabilitiesRow>(RaspEndpoints.appCapabilities(organizationId, appId), {
      params: _withoutEmpty({ buildId }),
    });

  /**
   * Fetches the organization's production events over a bounded window.
   *
   * @param organizationId - The organization whose console it is.
   * @param window - The window.
   * @returns The counts and the daily series.
   */
  public static readonly getOverview = (
    organizationId: number | string,
    window: ApiRaspWindow = {}
  ) =>
    apiRequest.get<ApiRaspOverviewRow>(RaspEndpoints.overview(organizationId), {
      params: _windowParams(window),
    });

  /**
   * ============================================================
   * THE EVAL EXPLORER
   * ============================================================
   */

  /**
   * Fetches a page of the organization's imported eval runs, newest first.
   *
   * @param organizationId - The organization whose console it is.
   * @param filters - The run dimensions to narrow to, and the page.
   * @returns The runs and the next cursor.
   */
  public static readonly getEvalRuns = (
    organizationId: number | string,
    filters: ApiRaspEvalRunsFilter = {}
  ) =>
    apiRequest.get<ApiRaspCursorPage<ApiRaspEvalRunRow>>(RaspEndpoints.evalRuns(organizationId), {
      params: _withoutEmpty({
        source_kind: filters.sourceKind,
        platform: filters.platform,
        carrier: filters.carrier,
        scenario_id: filters.scenarioId,
        target_core_commit: filters.targetCoreCommit,
        artifact_sha256: filters.artifactSha256,
        environment_code: filters.environmentCode,
        from_: filters.from,
        to: filters.to,
        limit: filters.limit,
        cursor: filters.cursor,
      }),
    });

  /**
   * Fetches one eval run, with its sources and artifacts.
   *
   * @param organizationId - The organization whose console it is.
   * @param runId - The run.
   * @returns The run.
   */
  public static readonly getEvalRun = (organizationId: number | string, runId: string) =>
    apiRequest.get<{ run: ApiRaspEvalRunDetail }>(RaspEndpoints.evalRun(organizationId, runId));

  /**
   * Fetches a page of one eval run's cases.
   *
   * @param organizationId - The organization whose console it is.
   * @param runId - The run.
   * @param limit - The page size.
   * @param cursor - Where the page starts.
   * @returns The cases and the next cursor.
   */
  public static readonly getEvalCases = (
    organizationId: number | string,
    runId: string,
    limit = 50,
    cursor = ''
  ) =>
    apiRequest.get<ApiRaspCursorPage<ApiRaspEvalCaseRow>>(
      RaspEndpoints.evalRunCases(organizationId, runId),
      { params: _withoutEmpty({ limit, cursor }) }
    );

  /**
   * Fetches one eval case, with how it reads and its evidence.
   *
   * @param organizationId - The organization whose console it is.
   * @param caseId - The case.
   * @returns The case.
   */
  public static readonly getEvalCase = (organizationId: number | string, caseId: string) =>
    apiRequest.get<{ case: ApiRaspEvalCaseDetail }>(RaspEndpoints.evalCase(organizationId, caseId));

  /**
   * Fetches what is known about one piece of eval evidence.
   *
   * @param organizationId - The organization whose console it is.
   * @param evidenceId - The evidence.
   * @returns Its metadata, and whether it can be downloaded.
   */
  public static readonly getEvalEvidence = (organizationId: number | string, evidenceId: string) =>
    apiRequest.get<{ evidence: ApiRaspEvalEvidenceMetadata }>(
      RaspEndpoints.evalEvidence(organizationId, evidenceId)
    );

  /**
   * Compares two eval runs, scenario by scenario.
   *
   * @param organizationId - The organization whose console it is.
   * @param baselineRunId - The run compared against.
   * @param candidateRunId - The run compared.
   * @returns The scenarios both ran, and which changed.
   */
  public static readonly compareEvalRuns = (
    organizationId: number | string,
    baselineRunId: string,
    candidateRunId: string
  ) =>
    apiRequest.get<ApiRaspEvalCompareRow>(RaspEndpoints.evalCompare(organizationId), {
      params: { baseline_run_id: baselineRunId, candidate_run_id: candidateRunId },
    });

  /**
   * ============================================================
   * LICENSING
   * ============================================================
   */

  /**
   * Fetches the organization's entitlement ledger.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The entitlements, oldest first.
   */
  public static readonly getLicences = (organizationId: number | string) =>
    apiRequest.get<{ licences: ApiRaspLicenceRow[] }>(RaspEndpoints.licensing(organizationId));

  /**
   * Fetches the licence signing keys and their custody.
   *
   * @param organizationId - The organization whose console it is.
   * @returns The keys, and the custody ladder.
   */
  public static readonly getLicenceKeyStatus = (organizationId: number | string) =>
    apiRequest.get<ApiRaspLicenceKeyStatus>(RaspEndpoints.licensingKeyStatus(organizationId));

  /**
   * Grants an entitlement, dated and audited.
   *
   * @param organizationId - The organization whose console it is.
   * @param body - The account, app, platform, bundle and last covered instant.
   * @returns The entitlement.
   */
  public static readonly grantLicence = (
    organizationId: number | string,
    body: ApiRaspLicenceGrantRequest
  ) =>
    apiRequest.post<{ licence: ApiRaspLicenceRow }>(RaspEndpoints.licensing(organizationId), body);

  /**
   * Revokes an entitlement: its state turns and its epoch rises.
   *
   * @param organizationId - The organization whose console it is.
   * @param entitlementId - The entitlement.
   * @returns The entitlement, revoked.
   */
  public static readonly revokeLicence = (organizationId: number | string, entitlementId: string) =>
    apiRequest.post<{ licence: ApiRaspLicenceRow }>(
      RaspEndpoints.licensingRevoke(organizationId, entitlementId),
      {}
    );
}
