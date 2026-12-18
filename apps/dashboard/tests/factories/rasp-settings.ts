import { faker } from '@faker-js/faker';

import type {
  ApiRaspApprovalRow,
  ApiRaspAuditRow,
  ApiRaspCursorPage,
  ApiRaspEvalCaseDetail,
  ApiRaspEvalCaseRow,
  ApiRaspEvalEvidenceMetadata,
  ApiRaspEvalRunDetail,
  ApiRaspEvalRunRow,
  ApiRaspLicenceKeyStatus,
  ApiRaspLicenceRow,
  ApiRaspSdkIntegrationRow,
  ApiRaspSdkPublicBundle,
} from '@irene/api/services/rasp';

/** A 64-character hex digest, as the API reports a SHA-256. */
export const buildSha256 = () =>
  faker.string.hexadecimal({ length: 64, prefix: '', casing: 'lower' });

/** An Android application id, e.g. `com.wallet.abcdefgh`. */
export const buildAndroidAppId = () =>
  `com.${faker.word.noun().replace(/\W/g, '')}.${faker.string.alpha({ length: 8, casing: 'lower' })}`;

/** One registered Android SDK release, declared and not verified. */
export const buildRaspSdkIntegration = (
  overrides: Partial<ApiRaspSdkIntegrationRow> = {}
): ApiRaspSdkIntegrationRow => ({
  id: faker.string.uuid(),
  appId: buildAndroidAppId(),
  platform: 'android',
  enrollmentRef: `enr_${faker.string.alphanumeric({ length: 8, casing: 'lower' })}`,
  releaseDigest: buildSha256(),
  certSha256: buildSha256(),
  releaseTrust: 'declared',
  createdAt: faker.date.past().toISOString(),
  ...overrides,
});

/** The public bundle of one release: public keys and pins only. */
export const buildRaspSdkBundle = (
  overrides: Partial<ApiRaspSdkPublicBundle> = {}
): ApiRaspSdkPublicBundle => ({
  formatVersion: 1,
  carrier: 'android-sdk',
  releaseTrust: 'declared',
  appId: buildAndroidAppId(),
  platform: 'android',
  enrollmentVersion: faker.number.int({ min: 1, max: 9 }),
  enrollmentRef: `enr_${faker.string.alphanumeric({ length: 8, casing: 'lower' })}`,
  releaseDigest: buildSha256(),
  certSha256: buildSha256(),
  telemetryUrl: faker.internet.url(),
  telemetryPins: [buildSha256()],
  policyKeyId: `pk_${faker.string.alphanumeric({ length: 6, casing: 'lower' })}`,
  policyPublicKeyBase64: faker.string.alphanumeric({ length: 40 }),
  ...overrides,
});

/** One entitlement of the ledger, active and ending a year or more from now. */
export const buildRaspLicence = (
  overrides: Partial<ApiRaspLicenceRow> = {}
): ApiRaspLicenceRow => ({
  id: faker.string.uuid(),
  account: faker.internet.domainWord(),
  appId: buildAndroidAppId(),
  platform: faker.helpers.arrayElement(['android', 'ios', '*']),
  bundle: '',
  state: 'active',
  source: faker.helpers.arrayElement(['console', 'signed', 'trial']),
  endsAt: faker.date.future({ years: 2, refDate: faker.date.soon({ days: 400 }) }).toISOString(),
  epoch: faker.number.int({ min: 1, max: 9 }),
  ...overrides,
});

/** The licence signing keys, one held in a hardware module. */
export const buildRaspLicenceKeyStatus = (
  overrides: Partial<ApiRaspLicenceKeyStatus> = {}
): ApiRaspLicenceKeyStatus => ({
  theKeys: [
    {
      keyId: `lk_${faker.string.alphanumeric({ length: 6, casing: 'lower' })}`,
      custody: 'L1 hardware module',
      created: faker.date.past().toISOString(),
    },
  ],
  theLadder: faker.lorem.sentence(),
  ...overrides,
});

/** One audit entry, written by a member. */
export const buildRaspAuditRow = (overrides: Partial<ApiRaspAuditRow> = {}): ApiRaspAuditRow => ({
  at: faker.date.recent().toISOString(),
  actorKind: 'user',
  actorId: faker.string.uuid(),
  action: faker.helpers.arrayElement(['policy.published', 'integration.paused', 'licence.granted']),
  entityType: faker.helpers.arrayElement(['policy', 'integration', 'entitlement']),
  entityId: faker.string.uuid(),
  details: { version: faker.number.int({ min: 1, max: 30 }) },
  ...overrides,
});

/** One approval, pending unless a test pins its state. */
export const buildRaspApproval = (
  overrides: Partial<ApiRaspApprovalRow> = {}
): ApiRaspApprovalRow => ({
  id: faker.string.uuid(),
  action: 'policy.publish',
  payload: { appId: buildAndroidAppId() },
  requestedBy: faker.internet.username(),
  decidedBy: '',
  state: 'pending',
  requestedAt: faker.date.recent().toISOString(),
  decidedAt: null,
  ...overrides,
});

/** One imported eval run. */
export const buildRaspEvalRun = (
  overrides: Partial<ApiRaspEvalRunRow> = {}
): ApiRaspEvalRunRow => ({
  id: faker.string.uuid(),
  sourceKind: faker.helpers.arrayElement(['attacker', 'acceptance', 'manual']),
  externalRunId: `run-${faker.string.alphanumeric({ length: 10, casing: 'lower' })}`,
  runDate: faker.date.past().toISOString().slice(0, 10),
  runAt: null,
  targetCoreCommit: faker.git.commitSha(),
  platform: 'android',
  carrier: 'wrapped',
  environmentCode: faker.helpers.arrayElement(['H', 'S', 'E', 'D', 'J', 'M']),
  recordVerdict: null,
  blockedClass: null,
  evidenceLevel: faker.helpers.arrayElement(['bench', 'device', 'analyst']),
  artifactSha256: buildSha256(),
  artifactDigestState: 'verified',
  summary: faker.lorem.sentence(),
  ...overrides,
});

/** A page of imported eval runs, the last unless a test pins a cursor. */
export const buildRaspEvalRunsPage = (
  items: ApiRaspEvalRunRow[] = [buildRaspEvalRun()],
  nextCursor: string | null = null
): ApiRaspCursorPage<ApiRaspEvalRunRow> => ({
  items,
  nextCursor,
  asOf: new Date().toISOString(),
});

/** One eval run with its published sources and the artefacts it measured. */
export const buildRaspEvalRunDetail = (
  overrides: Partial<ApiRaspEvalRunDetail> = {}
): ApiRaspEvalRunDetail => ({
  ...buildRaspEvalRun(),
  sources: [
    { path: `published/${faker.system.fileName()}`, sha256: buildSha256(), sourceCommit: null },
  ],
  artifacts: [{ role: 'apk', sha256: buildSha256(), digestState: 'verified', variant: null }],
  importedAt: faker.date.recent().toISOString(),
  ...overrides,
});

/** One case of a run: an attack the runtime detected, its effect unmeasured. */
export const buildRaspEvalCase = (
  overrides: Partial<ApiRaspEvalCaseRow> = {}
): ApiRaspEvalCaseRow => ({
  id: faker.string.uuid(),
  sourceRowKey: `AT-I0${faker.number.int({ min: 1, max: 9 })} attack ${faker.number.int({ min: 1, max: 9 })}`,
  scenarioId: `AT-I0${faker.number.int({ min: 1, max: 9 })}`,
  leg: 'attack',
  attackExecuted: null,
  attackLanded: null,
  detections: [{ threatId: `T-0${faker.number.int({ min: 10, max: 56 })}`, source: 'runtime' }],
  policyDecision: null,
  observedResponse: null,
  businessEffectCount: null,
  effectProbeKind: null,
  runnerVerdict: 'detected',
  blockedClass: null,
  evidenceLabel: 'bench',
  sourcePointer: `$.cases[${faker.number.int({ min: 0, max: 9 })}]`,
  ...overrides,
});

/** One case in full: how the server reads it, and one piece of evidence. */
export const buildRaspEvalCaseDetail = (
  overrides: Partial<ApiRaspEvalCaseDetail> = {}
): ApiRaspEvalCaseDetail => ({
  ...buildRaspEvalCase(),
  runId: faker.string.uuid(),
  environmentCode: 'S',
  note: null,
  interpretation: {
    prevention: 'unproven',
    preventionNote: faker.lorem.sentence(),
    effectMeasured: false,
  },
  evidence: [
    {
      id: faker.string.uuid(),
      kind: 'screenshot',
      sha256: buildSha256(),
      verification: 'publisher-declared',
      visibility: 'tenant',
      redactionState: 'raw',
      sourcePointer: `/cases/${faker.number.int({ min: 0, max: 9 })}/evidence/0`,
    },
  ],
  ...overrides,
});

/** What is known about one piece of evidence: raw and declared, so not downloadable. */
export const buildRaspEvalEvidence = (
  overrides: Partial<ApiRaspEvalEvidenceMetadata> = {}
): ApiRaspEvalEvidenceMetadata => ({
  id: faker.string.uuid(),
  kind: 'screenshot',
  sha256: buildSha256(),
  verification: 'publisher-declared',
  visibility: 'tenant',
  redactionState: 'raw',
  sourcePointer: null,
  caseId: faker.string.uuid(),
  downloadable: false,
  downloadState: 'refused',
  ...overrides,
});
