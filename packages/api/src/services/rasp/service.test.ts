import { faker } from '@faker-js/faker';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { RaspEndpoints, RaspService, type ApiRaspReportRequest } from '@irene/api/services/rasp';
import { getApiErrorPayload } from '@irene/api/utils/errors';
import { buildRaspAppRow, buildRaspAssistantAnswer, buildRaspBuildRow } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';
import { recordRequestConfigs } from '@tests/utils';

/** One request as it reached the network: what mycroft would be asked to forward. */
interface CapturedRequest {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
  headers: Headers;
}

let organizationId: number;
let captured: CapturedRequest[] = [];

/**
 * Answers every RASP call of every organization with `answer`, recording what was sent.
 *
 * @param answer - The body to answer with.
 */
const answerRasp = (answer: JsonBodyType = {}) =>
  server.use(
    http.all(buildAPITestURL('api/organizations/:organization/rasp/*'), async ({ request }) => {
      const url = new URL(request.url);
      const contentType = request.headers.get('content-type') ?? '';

      /* A multipart body is read from the request config instead, where the form is intact. */
      const body: unknown = contentType.includes('application/json') ? await request.json() : null;

      captured.push({
        method: request.method,
        path: decodeURIComponent(url.pathname).replace(/^\//, ''),
        query: Object.fromEntries(url.searchParams),
        body,
        headers: request.headers,
      });

      return HttpResponse.json(answer);
    })
  );

const lastRequest = () => captured.at(-1);

/** The console path mycroft forwards, under this organization. */
const consolePath = (path: string) => `api/organizations/${organizationId}/rasp/${path}`;

beforeEach(() => {
  organizationId = faker.number.int({ min: 1, max: 9999 });
  captured = [];
});

afterEach(() => {
  captured = [];
});

/** A report every Monday at eight, about every app. */
const WEEKLY_REPORT: ApiRaspReportRequest = {
  name: 'Weekly',
  appIds: [],
  cadence: 'weekly',
  weekday: 0,
  monthDay: '1',
  hour: 8,
  timezone: 'Asia/Kolkata',
  recipients: ['soc@example.com'],
};

describe('RaspEndpoints', () => {
  it('nests every console path under the organization in the URL', () => {
    expect(RaspEndpoints.apps(organizationId)).toBe(consolePath('apps'));
  });

  it('encodes the organization and every segment, so a value cannot add a segment', () => {
    expect(RaspEndpoints.event('4/2', 'a/b')).toBe('api/organizations/4%2F2/rasp/events/a%2Fb');
  });

  it.each([
    ['me', RaspEndpoints.me, 'me'],
    ['tenantReadiness', RaspEndpoints.tenantReadiness, 'tenant/readiness'],
    ['tenantDefaultPolicy', RaspEndpoints.tenantDefaultPolicy, 'tenant/default-policy'],
    ['sdkEnrollments', RaspEndpoints.sdkEnrollments, 'sdk/enrollments'],
    ['installsRisk', RaspEndpoints.installsRisk, 'installs/risk'],
    ['eventsDigest', RaspEndpoints.eventsDigest, 'events/digest'],
    ['quarantineSummary', RaspEndpoints.quarantineSummary, 'quarantine/summary'],
    ['evalRuns', RaspEndpoints.evalRuns, 'evals/runs'],
    ['evalCompare', RaspEndpoints.evalCompare, 'evals/compare'],
  ])('builds %s as the console path %s', (_, build, path) => {
    expect(build(organizationId)).toBe(consolePath(path));
  });

  it.each([
    ['reportDownload', RaspEndpoints.reportDownload, 'reports/7/periods/latest/download'],
    ['buildArtefact', RaspEndpoints.buildArtefact, 'builds/7/artefact'],
    ['sdkEnrollmentBundle', RaspEndpoints.sdkEnrollmentBundle, 'sdk/enrollments/7/bundle'],
  ])('builds the download path %s for one resource', (_, build, path) => {
    expect(build(organizationId, '7')).toBe(consolePath(path));
  });
});

describe('RaspService reads', () => {
  beforeEach(() => answerRasp());

  it.each([
    ['getMe', () => RaspService.getMe(organizationId), 'me'],
    [
      'getTenantReadiness',
      () => RaspService.getTenantReadiness(organizationId),
      'tenant/readiness',
    ],
    [
      'getDefaultPolicy',
      () => RaspService.getDefaultPolicy(organizationId),
      'tenant/default-policy',
    ],
    ['getSdkIntegrations', () => RaspService.getSdkIntegrations(organizationId), 'sdk/enrollments'],
    [
      'getSdkBundle',
      () => RaspService.getSdkBundle(organizationId, 'enr-1'),
      'sdk/enrollments/enr-1/bundle',
    ],
    ['getApps', () => RaspService.getApps(organizationId), 'apps'],
    ['getRisk', () => RaspService.getRisk(organizationId), 'installs/risk'],
    ['getEventsDigest', () => RaspService.getEventsDigest(organizationId), 'events/digest'],
    ['getEvent', () => RaspService.getEvent(organizationId, 'evt-1'), 'events/evt-1'],
    [
      'getQuarantineSummary',
      () => RaspService.getQuarantineSummary(organizationId),
      'quarantine/summary',
    ],
    ['getThreats', () => RaspService.getThreats(organizationId), 'threats'],
    [
      'getThreatEvent',
      () => RaspService.getThreatEvent(organizationId, '7'),
      'threat-center/events/7',
    ],
    [
      'getThreatDevice',
      () => RaspService.getThreatDevice(organizationId, 'dev-1'),
      'threat-center/devices/dev-1',
    ],
    ['getApprovals', () => RaspService.getApprovals(organizationId), 'approvals'],
    ['getLicences', () => RaspService.getLicences(organizationId), 'licensing'],
    [
      'getLicenceKeyStatus',
      () => RaspService.getLicenceKeyStatus(organizationId),
      'licensing/key-status',
    ],
    ['getProfiles', () => RaspService.getProfiles(organizationId), 'profiles'],
    [
      'getMessages',
      () => RaspService.getMessages(organizationId, 'com.acme'),
      'apps/com.acme/messages',
    ],
    [
      'getCurrentPolicy',
      () => RaspService.getCurrentPolicy(organizationId, 'com.acme'),
      'apps/com.acme/policies/current',
    ],
    [
      'getLocaleTable',
      () => RaspService.getLocaleTable(organizationId, 'com.acme'),
      'apps/com.acme/messages/table',
    ],
    ['getHealth', () => RaspService.getHealth(organizationId), 'health'],
    ['getReports', () => RaspService.getReports(organizationId), 'reports'],
    ['getReport', () => RaspService.getReport(organizationId, 'r-1'), 'reports/r-1'],
    [
      'getReportPeriod',
      () => RaspService.getReportPeriod(organizationId, 'r-1'),
      'reports/r-1/periods/latest',
    ],
    ['getIntegrations', () => RaspService.getIntegrations(organizationId), 'integrations'],
    ['getBuild', () => RaspService.getBuild(organizationId, 'b-1'), 'builds/b-1'],
    ['getEvalRun', () => RaspService.getEvalRun(organizationId, 'run-1'), 'evals/runs/run-1'],
    ['getEvalCase', () => RaspService.getEvalCase(organizationId, 'case-1'), 'evals/cases/case-1'],
    [
      'getEvalEvidence',
      () => RaspService.getEvalEvidence(organizationId, 'ev-1'),
      'evals/evidence/ev-1',
    ],
  ])('%s reads GET %s of the organization', async (_, call, path) => {
    await call();

    expect(lastRequest()).toMatchObject({ method: 'GET', path: consolePath(path), query: {} });
  });

  it.each([
    [
      'getInstalls',
      () => RaspService.getInstalls(organizationId, { state: 'active', appId: '', limit: 20 }),
      'installs',
      { state: 'active', limit: '20' },
    ],
    [
      'getEvents',
      () => RaspService.getEvents(organizationId, { threat_id: 'hook', cursor: '' }),
      'events',
      { threat_id: 'hook' },
    ],
    [
      'getQuarantine',
      () => RaspService.getQuarantine(organizationId),
      'quarantine',
      { limit: '50' },
    ],
    ['getAudit', () => RaspService.getAudit(organizationId, 10), 'audit', { limit: '10' }],
    ['getPatterns', () => RaspService.getPatterns(organizationId), 'patterns', { window: '24' }],
    [
      'getThreatSummary',
      () => RaspService.getThreatSummary(organizationId, { range: '24h', platform: '' }),
      'threat-center/summary',
      { range: '24h' },
    ],
    [
      'getThreatChart',
      () => RaspService.getThreatChart(organizationId, { range: '24h', platform: '' }),
      'threat-center/chart',
      { range: '24h' },
    ],
    [
      'getTopDetections',
      () => RaspService.getTopDetections(organizationId, { range: '24h', platform: '' }),
      'threat-center/top-detections',
      { range: '24h' },
    ],
    [
      'getThreatPatterns',
      () => RaspService.getThreatPatterns(organizationId, { range: '24h', platform: '' }),
      'threat-center/patterns',
      { range: '24h' },
    ],
    [
      'getThreatHealth',
      () => RaspService.getThreatHealth(organizationId, { range: '24h', platform: '' }),
      'threat-center/health',
      { range: '24h' },
    ],
    [
      'getThreatEvents',
      () => RaspService.getThreatEvents(organizationId, { range: '24h', platform: '' }),
      'threat-center/events',
      { range: '24h' },
    ],
    [
      'getThreatDevices',
      () => RaspService.getThreatDevices(organizationId, { range: '24h', platform: '' }),
      'threat-center/devices',
      { range: '24h' },
    ],
    [
      'getTopApps',
      () => RaspService.getTopApps(organizationId, { by: 'version', app_id: undefined }),
      'threat-center/top-apps',
      { by: 'version' },
    ],
    ['search', () => RaspService.search(organizationId, 'root'), 'search', { q: 'root' }],
    [
      'getDeliveries',
      () =>
        RaspService.getDeliveries(organizationId, 'int-1', {
          status: 'waiting',
          limit: 10,
          offset: 20,
        }),
      'integrations/int-1/deliveries',
      { state: 'pending', limit: '10', offset: '20' },
    ],
    [
      'getDeliveries of every status',
      () => RaspService.getDeliveries(organizationId, 'int-1', { limit: 10, offset: 0 }),
      'integrations/int-1/deliveries',
      { limit: '10', offset: '0' },
    ],
    [
      'getDelivery',
      () => RaspService.getDelivery(organizationId, 'int-1', 'd-1'),
      'integrations/int-1/deliveries/d-1',
      {},
    ],
    [
      'getIntegrationSummary',
      () => RaspService.getIntegrationSummary(organizationId, 'int-1'),
      'integrations/int-1/summary',
      {},
    ],
    [
      'getIntegrationSample',
      () => RaspService.getIntegrationSample(organizationId, 'int-1'),
      'integrations/int-1/sample',
      {},
    ],
    [
      'getAppOverview',
      () => RaspService.getAppOverview(organizationId, 'com.acme', { from: '2026-12-01' }),
      'apps/com.acme/overview',
      { from_: '2026-12-01' },
    ],
    [
      'getAppBuilds',
      () =>
        RaspService.getAppBuilds(organizationId, 'com.acme', {
          status: 'failed',
          limit: 10,
          offset: 20,
        }),
      'apps/com.acme/builds',
      { status: 'failed', limit: '10', offset: '20' },
    ],
    [
      'getCapabilities',
      () => RaspService.getCapabilities(organizationId, 'com.acme', 'b-1'),
      'apps/com.acme/capabilities',
      { buildId: 'b-1' },
    ],
    [
      'getOverview',
      () => RaspService.getOverview(organizationId, { from: '2026-12-01', to: '2026-12-08' }),
      'overview',
      { from_: '2026-12-01', to: '2026-12-08' },
    ],
    [
      'getEvalCases',
      () => RaspService.getEvalCases(organizationId, 'run-1'),
      'evals/runs/run-1/cases',
      { limit: '50' },
    ],
    [
      'compareEvalRuns',
      () => RaspService.compareEvalRuns(organizationId, 'run-1', 'run-2'),
      'evals/compare',
      { baseline_run_id: 'run-1', candidate_run_id: 'run-2' },
    ],
    [
      'getAppSettings',
      () => RaspService.getAppSettings(organizationId, 'com.acme'),
      'apps/com.acme/settings',
      {},
    ],
    [
      'getAppKeys',
      () => RaspService.getAppKeys(organizationId, 'com.acme'),
      'apps/com.acme/keys',
      {},
    ],
    [
      'getAppPolicy',
      () => RaspService.getAppPolicy(organizationId, 'com.acme'),
      'apps/com.acme/policy',
      {},
    ],
    [
      'getPolicyResponses',
      () => RaspService.getPolicyResponses(organizationId, 'com.acme'),
      'apps/com.acme/policy/responses',
      {},
    ],
    [
      'getPolicyVersions',
      () => RaspService.getPolicyVersions(organizationId, 'com.acme', { limit: 10, offset: 20 }),
      'apps/com.acme/policy/versions',
      { limit: '10', offset: '20' },
    ],
    [
      'getPolicyActivity',
      () => RaspService.getPolicyActivity(organizationId, 'com.acme', { limit: 10, offset: 20 }),
      'apps/com.acme/policy/activity',
      { limit: '10', offset: '20' },
    ],
  ])('%s sends only the filters that carry a value', async (_, call, path, query) => {
    await call();

    expect(lastRequest()).toMatchObject({ method: 'GET', path: consolePath(path), query });
  });

  it('sends no filters for a list read with its defaults', async () => {
    await RaspService.getInstalls(organizationId);
    await RaspService.getEvents(organizationId);
    await RaspService.getAppOverview(organizationId, 'com.acme');
    await RaspService.getOverview(organizationId);
    await RaspService.getCapabilities(organizationId, 'com.acme');
    await RaspService.getEvalRuns(organizationId);

    expect(captured.map((request) => request.query)).toEqual([{}, {}, {}, {}, {}, {}]);
  });

  it('names the eval run filters as the server reads them', async () => {
    await RaspService.getEvalRuns(organizationId, {
      sourceKind: 'lab',
      platform: 'android',
      carrier: 'wrap',
      scenarioId: 'frida',
      targetCoreCommit: 'abc',
      artifactSha256: 'def',
      environmentCode: 'pixel',
      from: '2026-12-01',
      to: '2026-12-08',
      limit: 25,
      cursor: '',
    });

    expect(lastRequest()).toMatchObject({
      path: consolePath('evals/runs'),
      query: {
        source_kind: 'lab',
        platform: 'android',
        carrier: 'wrap',
        scenario_id: 'frida',
        target_core_commit: 'abc',
        artifact_sha256: 'def',
        environment_code: 'pixel',
        from_: '2026-12-01',
        to: '2026-12-08',
        limit: '25',
      },
    });
  });

  it('returns the body rasp-api answered with', async () => {
    const apps = [buildRaspAppRow(), buildRaspAppRow()];

    answerRasp({ apps });

    await expect(RaspService.getApps(organizationId)).resolves.toEqual({ apps });
  });
});

describe('RaspService writes', () => {
  beforeEach(() => answerRasp());

  it.each([
    [
      'setDefaultPolicy',
      () => RaspService.setDefaultPolicy(organizationId, 'p-1', 3),
      'PUT',
      'tenant/default-policy',
      { profileId: 'p-1', revision: 3 },
    ],
    [
      'enrollSdk',
      () =>
        RaspService.enrollSdk(organizationId, {
          appId: 'com.acme',
          platform: 'android',
          certSha256: 'aa',
          releaseDigest: 'bb',
        }),
      'POST',
      'sdk/enrollments',
      { appId: 'com.acme', platform: 'android', certSha256: 'aa', releaseDigest: 'bb' },
    ],
    [
      'revokeInstall',
      () => RaspService.revokeInstall(organizationId, 'i-1'),
      'POST',
      'installs/i-1/revoke-request',
      {},
    ],
    [
      'restoreInstall',
      () => RaspService.restoreInstall(organizationId, 'i-1'),
      'POST',
      'installs/i-1/restore-request',
      {},
    ],
    [
      'grantLicence',
      () =>
        RaspService.grantLicence(organizationId, {
          account: 'acme',
          appId: '*',
          platform: 'android',
          bundle: '',
          endsAt: null,
        }),
      'POST',
      'licensing',
      { account: 'acme', appId: '*', platform: 'android', bundle: '', endsAt: null },
    ],
    [
      'revokeLicence',
      () => RaspService.revokeLicence(organizationId, 'ent-1'),
      'POST',
      'licensing/ent-1/revoke',
      {},
    ],
    [
      'decideApproval',
      () => RaspService.decideApproval(organizationId, 'a-1', false),
      'POST',
      'approvals/a-1/decide',
      { approve: false },
    ],
    [
      'requestPublish',
      () => RaspService.requestPublish(organizationId, 'com.acme', { rules: [] }),
      'POST',
      'apps/com.acme/policies/publish-request',
      { appId: 'com.acme', document: { rules: [] }, rolloutPercent: 100 },
    ],
    [
      'createProfile',
      () => RaspService.createProfile(organizationId, { name: 'Strict' }),
      'POST',
      'profiles',
      { name: 'Strict' },
    ],
    [
      'putMessage',
      () =>
        RaspService.putMessage(organizationId, 'com.acme', {
          language: 'en',
          key: 'warn',
          text: 'Careful',
        }),
      'PUT',
      'apps/com.acme/messages',
      { language: 'en', key: 'warn', text: 'Careful' },
    ],
    [
      'deleteMessage',
      () => RaspService.deleteMessage(organizationId, 'com.acme', 'en', 'warn'),
      'DELETE',
      'apps/com.acme/messages/en/warn',
      null,
    ],
    [
      'previewPolicy',
      () => RaspService.previewPolicy(organizationId, 'com.acme', { rules: [] }),
      'POST',
      'apps/com.acme/policies/preview',
      { document: { rules: [] }, expectedVersion: 0, expectedEtag: '' },
    ],
    [
      'createReport',
      () => RaspService.createReport(organizationId, WEEKLY_REPORT),
      'POST',
      'reports',
      WEEKLY_REPORT,
    ],
    [
      'updateReport',
      () => RaspService.updateReport(organizationId, 'r-1', { revision: 3, hour: 9 }),
      'PATCH',
      'reports/r-1',
      { revision: 3, hour: 9 },
    ],
    [
      'actOnReport',
      () => RaspService.actOnReport(organizationId, 'r-1', 'restore'),
      'POST',
      'reports/r-1/restore',
      null,
    ],
    [
      'deleteReport',
      () => RaspService.deleteReport(organizationId, 'r-1'),
      'DELETE',
      'reports/r-1',
      null,
    ],
    [
      'createIntegration',
      () =>
        RaspService.createIntegration(organizationId, {
          kind: 'webhook',
          name: 'SOC',
          url: 'https://soc.example.com',
          appIds: [],
          minSeverity: 'high',
          includeIds: false,
          generateSecret: true,
        }),
      'POST',
      'integrations',
      {
        kind: 'webhook',
        name: 'SOC',
        url: 'https://soc.example.com',
        appIds: [],
        minSeverity: 'high',
        includeIds: false,
        generateSecret: true,
      },
    ],
    [
      'checkSplunk',
      () =>
        RaspService.checkSplunk(organizationId, {
          url: 'https://splunk.example.com',
          token: 'FAKE-TOKEN-NOT-REAL',
        }),
      'POST',
      'integrations/check-splunk',
      { url: 'https://splunk.example.com', token: 'FAKE-TOKEN-NOT-REAL' },
    ],
    [
      'updateIntegration',
      () =>
        RaspService.updateIntegration(organizationId, 'int-1', {
          settingsRevision: 3,
          name: 'SOC',
        }),
      'PATCH',
      'integrations/int-1',
      { settingsRevision: 3, name: 'SOC' },
    ],
    [
      'actOnIntegration',
      () => RaspService.actOnIntegration(organizationId, 'int-1', 'resume'),
      'POST',
      'integrations/int-1/resume',
      null,
    ],
    [
      'testIntegration',
      () => RaspService.testIntegration(organizationId, 'int-1'),
      'POST',
      'integrations/int-1/test',
      null,
    ],
    [
      'rotateIntegrationSecret',
      () => RaspService.rotateIntegrationSecret(organizationId, 'int-1'),
      'POST',
      'integrations/int-1/rotate-secret',
      null,
    ],
    [
      'resendDelivery',
      () => RaspService.resendDelivery(organizationId, 'int-1', 'd-1'),
      'POST',
      'integrations/int-1/outbox/d-1/replay',
      null,
    ],
    [
      'resendFailedDeliveries',
      () => RaspService.resendFailedDeliveries(organizationId, 'int-1'),
      'POST',
      'integrations/int-1/resend-failed',
      null,
    ],
    [
      'deleteIntegration',
      () => RaspService.deleteIntegration(organizationId, 'int-1'),
      'DELETE',
      'integrations/int-1',
      null,
    ],
    [
      'updateAppSettings',
      () => RaspService.updateAppSettings(organizationId, 'com.acme', { sampleVpn: true }),
      'PATCH',
      'apps/com.acme/settings',
      { sampleVpn: true },
    ],
    [
      'createAppKey',
      () => RaspService.createAppKey(organizationId, 'com.acme', 'CI'),
      'POST',
      'apps/com.acme/keys',
      { name: 'CI' },
    ],
    [
      'revokeAppKey',
      () => RaspService.revokeAppKey(organizationId, 'com.acme', 'k-1'),
      'DELETE',
      'apps/com.acme/keys/k-1',
      null,
    ],
    [
      'publishPolicyResponses',
      () =>
        RaspService.publishPolicyResponses(organizationId, 'com.acme', 3, {
          B13: { response: 'hard_block' },
        }),
      'POST',
      'apps/com.acme/policy/publish',
      { fromVersion: 3, changes: { B13: { response: 'hard_block' } } },
    ],
    [
      'rollOutPolicy',
      () => RaspService.rollOutPolicy(organizationId, 'com.acme', 3, 50),
      'POST',
      'apps/com.acme/policy/rollout',
      { fromVersion: 3, toPercent: 50 },
    ],
    [
      'rollBackPolicy',
      () => RaspService.rollBackPolicy(organizationId, 'com.acme', 2),
      'POST',
      'apps/com.acme/policies/rollback-request',
      { version: 2 },
    ],
  ])('%s sends %s to %s with its body', async (_, call, method, path, body) => {
    await call();

    expect(lastRequest()).toMatchObject({ method, path: consolePath(path), body });
  });
});

describe('RaspService.uploadBuild', () => {
  const file = new File(['apk'], `${faker.word.noun()}.apk`);
  let recorder: ReturnType<typeof recordRequestConfigs>;

  /** The form the latest upload sent, entry by entry. */
  const sentForm = () => {
    const form = recorder.latest()?.data;

    return form instanceof FormData ? Object.fromEntries(form.entries()) : null;
  };

  beforeEach(() => {
    recorder = recordRequestConfigs();
  });

  afterEach(() => {
    recorder.stop();
  });

  it('uploads the binary with its mode, and no profile when none is pinned', async () => {
    answerRasp({ buildId: 'b-1', status: 'queued' });

    await RaspService.uploadBuild(organizationId, 'com.acme', { file });

    expect(lastRequest()).toMatchObject({
      method: 'POST',
      path: consolePath('apps/com.acme/builds'),
    });

    expect(sentForm()).toEqual({ binary: file, protectionMode: 'monitor' });
  });

  it('pins the profile revision it is given', async () => {
    answerRasp({ buildId: 'b-1', status: 'queued' });

    await RaspService.uploadBuild(organizationId, 'com.acme', {
      file,
      profile: { id: 'p-1', revision: 4 },
      protectionMode: 'protective',
    });

    expect(sentForm()).toEqual({
      binary: file,
      protectionMode: 'protective',
      profileId: 'p-1',
      revision: '4',
    });
  });

  it('asks for an asynchronous build under the idempotency key it is given', async () => {
    answerRasp({ buildId: 'b-1', status: 'queued' });

    await expect(
      RaspService.uploadBuild(organizationId, 'com.acme', { file, idempotencyKey: 'key-1' })
    ).resolves.toEqual({ buildId: 'b-1', status: 'queued' });

    expect(lastRequest()?.headers.get('x-idempotency-key')).toBe('key-1');
    expect(lastRequest()?.headers.get('prefer')).toBe('respond-async');
  });

  it('reads the build id and status from the whole build when the server answers at once', async () => {
    const build = buildRaspBuildRow();

    answerRasp({ build });

    await expect(RaspService.uploadBuild(organizationId, 'com.acme', { file })).resolves.toEqual({
      buildId: build.id,
      status: build.status,
    });

    expect(lastRequest()?.headers.get('x-idempotency-key')).toBeNull();
  });
});

describe('RaspService.downloadBuildArtefact', () => {
  it('reads the artefact of the build as a binary, under the organization', async () => {
    const buildId = faker.string.uuid();
    const bytes = faker.string.alphanumeric(32);

    server.use(
      http.get(
        buildAPITestURL(`api/organizations/${organizationId}/rasp/builds/${buildId}/artefact`),
        () => new HttpResponse(bytes, { headers: { 'Content-Type': 'application/octet-stream' } })
      )
    );

    const artefact = await RaspService.downloadBuildArtefact(organizationId, buildId);

    expect(artefact).toBeInstanceOf(Blob);
    await expect(artefact.text()).resolves.toBe(bytes);
  });

  it('reads back the reason of a refusal that arrived as a blob', async () => {
    const buildId = faker.string.uuid();
    const detail = faker.lorem.sentence();

    server.use(
      http.get(
        buildAPITestURL(`api/organizations/${organizationId}/rasp/builds/${buildId}/artefact`),
        () => HttpResponse.json({ reason: 'artefact_expired', detail }, { status: 410 })
      )
    );

    const refusal = await RaspService.downloadBuildArtefact(organizationId, buildId).catch(
      (error: unknown) => error
    );

    expect(getApiErrorPayload(refusal)).toEqual({ reason: 'artefact_expired', detail });
  });

  it('leaves a refusal body that is not JSON as it came', async () => {
    const buildId = faker.string.uuid();

    server.use(
      http.get(
        buildAPITestURL(`api/organizations/${organizationId}/rasp/builds/${buildId}/artefact`),
        () => new HttpResponse('gateway timeout', { status: 504 })
      )
    );

    const refusal = await RaspService.downloadBuildArtefact(organizationId, buildId).catch(
      (error: unknown) => error
    );

    expect(getApiErrorPayload(refusal)).toBeInstanceOf(Blob);
  });

  it('passes on a failure that carried no response', async () => {
    const buildId = faker.string.uuid();

    server.use(
      http.get(
        buildAPITestURL(`api/organizations/${organizationId}/rasp/builds/${buildId}/artefact`),
        () => HttpResponse.error()
      )
    );

    await expect(RaspService.downloadBuildArtefact(organizationId, buildId)).rejects.toThrow();
  });
});

describe('RaspService.downloadReport', () => {
  it('reads the latest period as a file, under the organization', async () => {
    const reportId = faker.string.uuid();
    const csv = `threatId,events\n${faker.word.noun()},${faker.number.int({ max: 99 })}\n`;

    server.use(
      http.get(
        buildAPITestURL(
          `api/organizations/${organizationId}/rasp/reports/${reportId}/periods/latest/download`
        ),
        () => new HttpResponse(csv, { headers: { 'Content-Type': 'text/csv' } })
      )
    );

    const file = await RaspService.downloadReport(organizationId, reportId);

    expect(file).toBeInstanceOf(Blob);
    await expect(file.text()).resolves.toBe(csv);
  });

  it('reads back the reason of a refusal that arrived as a blob', async () => {
    const reportId = faker.string.uuid();
    const detail = faker.lorem.sentence();

    server.use(
      http.get(
        buildAPITestURL(
          `api/organizations/${organizationId}/rasp/reports/${reportId}/periods/latest/download`
        ),
        () => HttpResponse.json({ reason: 'report_unknown', detail }, { status: 404 })
      )
    );

    const refusal = await RaspService.downloadReport(organizationId, reportId).catch(
      (error: unknown) => error
    );

    expect(getApiErrorPayload(refusal)).toEqual({ reason: 'report_unknown', detail });
  });
});

describe('RaspService.askAssistant', () => {
  it('asks production questions over the last 24 complete hours', async () => {
    const answer = buildRaspAssistantAnswer('detection_trend');

    answerRasp(answer);

    await expect(
      RaspService.askAssistant(organizationId, 'detection_trend', 'en')
    ).resolves.toEqual(answer);

    expect(lastRequest()).toMatchObject({
      method: 'POST',
      path: consolePath('assistant/production/ask'),
      body: { intent: 'detection_trend', windowPreset: 'last_24_complete_hours', locale: 'en' },
    });
  });

  it('asks the eval question over the last 30 complete days', async () => {
    answerRasp(buildRaspAssistantAnswer('eval_evidence_mix'));

    await RaspService.askAssistant(organizationId, 'eval_evidence_mix', 'de');

    expect(lastRequest()).toMatchObject({
      path: consolePath('assistant/evals/ask'),
      body: { intent: 'eval_evidence_mix', windowPreset: 'last_30_complete_days', locale: 'de' },
    });
  });

  it('rejects an answer whose figures do not reconcile', async () => {
    answerRasp(buildRaspAssistantAnswer('threat_family_mix', { facts: [] }));

    await expect(
      RaspService.askAssistant(organizationId, 'threat_family_mix', 'en')
    ).rejects.toMatchObject({ name: 'RaspAssistantContractError' });
  });
});
