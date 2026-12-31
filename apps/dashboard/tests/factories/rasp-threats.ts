import { faker } from '@faker-js/faker';

import {
  RASP_THREAT_SEVERITIES,
  type ApiRaspThreatBucket,
  type ApiRaspThreatDevice,
  type ApiRaspThreatEventDetail,
  type ApiRaspThreatHealth,
  type ApiRaspThreatPattern,
  type ApiRaspThreatSummary,
} from '@irene/api/services/rasp';

const buildCount = () => faker.number.int({ min: 1, max: 900 });
const buildSeverity = () => faker.helpers.arrayElement(RASP_THREAT_SEVERITIES);
const buildDetection = () => faker.helpers.arrayElement(['device.root', 'instr.frida', 'net.vpn']);

/** An app id as the tenant enrols one. */
const buildAppId = () =>
  `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`;

const buildInstallId = () =>
  `inst_${faker.string.hexadecimal({ length: 16, prefix: '', casing: 'lower' })}`;

/** Threat Center's figures, with a period before to compare with. */
export const buildRaspThreatSummary = (
  overrides: Partial<ApiRaspThreatSummary> = {}
): ApiRaspThreatSummary => ({
  detections: buildCount(),
  blockedShare: 40,
  devicesAffected: buildCount(),
  installsAffectedShare: 12.5,
  newDevices: buildCount(),
  latestPolicyShare: 90,
  previous: {
    detections: buildCount(),
    blockedShare: 30,
    devicesAffected: buildCount(),
    newDevices: buildCount(),
  },
  ...overrides,
});

/** One bar of the detections chart. */
export const buildRaspThreatBucket = (
  overrides: Partial<ApiRaspThreatBucket> = {}
): ApiRaspThreatBucket => ({
  start: faker.date.recent().toISOString(),
  critical: buildCount(),
  high: buildCount(),
  medium: buildCount(),
  low: buildCount(),
  ...overrides,
});

/** A detection that rose in the last 24 hours. */
export const buildRaspThreatPattern = (
  overrides: Partial<ApiRaspThreatPattern> = {}
): ApiRaspThreatPattern => ({
  id: faker.string.uuid(),
  detection: buildDetection(),
  severity: buildSeverity(),
  appId: buildAppId(),
  platform: 'android',
  events: buildCount(),
  devices: buildCount(),
  blockedShare: 75,
  startedAt: faker.date.recent().toISOString(),
  trend: Array.from({ length: 8 }, buildCount),
  appVersion: faker.system.semver(),
  model: `Pixel ${faker.number.int({ min: 5, max: 11 })}`,
  osVersion: `Android ${faker.number.int({ min: 10, max: 17 })}`,
  ...overrides,
});

/** How the installs did, with what today's phones do not report left unknown. */
export const buildRaspThreatHealth = (
  overrides: Partial<ApiRaspThreatHealth> = {}
): ApiRaspThreatHealth => ({
  installsReporting: buildCount(),
  installsRegistered: buildCount(),
  startedCleanlyShare: null,
  failedStarts: null,
  policyFetchedShare: null,
  badSignatures: null,
  goneQuiet: null,
  ...overrides,
});

/** One event, with the phone's own message. */
export const buildRaspThreatEvent = (
  overrides: Partial<ApiRaspThreatEventDetail> = {}
): ApiRaspThreatEventDetail => ({
  id: faker.string.numeric({ length: 9, allowLeadingZeros: false }),
  eventId: `evt_${faker.string.alphanumeric({ length: 13, casing: 'lower' })}`,
  detection: buildDetection(),
  severity: buildSeverity(),
  response: faker.helpers.arrayElement(['monitor', 'soft_block', 'hard_block']),
  appId: buildAppId(),
  platform: 'android',
  appVersion: faker.system.semver(),
  policyVersion: buildCount(),
  deviceId: faker.string.uuid(),
  installId: buildInstallId(),
  model: `Pixel ${faker.number.int({ min: 5, max: 11 })}`,
  osVersion: `Android ${faker.number.int({ min: 10, max: 17 })}`,
  region: null,
  evidence: { signature: faker.word.noun() },
  supportCode: null,
  receivedAt: faker.date.recent().toISOString(),
  detectedAt: faker.date.recent().toISOString(),
  record: { nonce: faker.string.uuid() },
  ...overrides,
});

/** One app on one phone, with at least one detection. */
export const buildRaspThreatDevice = (
  overrides: Partial<ApiRaspThreatDevice> = {}
): ApiRaspThreatDevice => ({
  id: faker.string.uuid(),
  installId: buildInstallId(),
  appId: buildAppId(),
  platform: 'android',
  appVersion: faker.system.semver(),
  model: `Pixel ${faker.number.int({ min: 5, max: 11 })}`,
  osVersion: `Android ${faker.number.int({ min: 10, max: 17 })}`,
  region: null,
  topDetection: buildDetection(),
  severity: buildSeverity(),
  events: buildCount(),
  risk: faker.number.int({ min: 1, max: 100 }),
  sessionRisk: faker.number.int({ min: 1, max: 100 }),
  firstSeenAt: faker.date.past().toISOString(),
  lastSeenAt: faker.date.recent().toISOString(),
  blocked: false,
  ...overrides,
});
