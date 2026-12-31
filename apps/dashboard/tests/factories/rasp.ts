import { faker } from '@faker-js/faker';

import type {
  ApiRaspAppBuildRow,
  ApiRaspAppBuildsPage,
  ApiRaspAppKeyRow,
  ApiRaspAppOverviewRow,
  ApiRaspAppRow,
  ApiRaspAppSettings,
  ApiRaspBuildRow,
  ApiRaspCapabilitiesRow,
  ApiRaspCapabilityRow,
  ApiRaspEventsDigest,
  ApiRaspMeRow,
  ApiRaspProfileRow,
} from '@irene/api/services/rasp';

/** A 64-character hex digest, as the API reports a SHA-256. */
const buildSha256 = () => faker.string.hexadecimal({ length: 64, prefix: '', casing: 'lower' });

/** The signed-in member as rasp-api sees them, holding the scopes a test names. */
export const buildRaspMe = (overrides: Partial<ApiRaspMeRow> = {}): ApiRaspMeRow => ({
  tenant: faker.internet.domainWord(),
  subject: faker.string.uuid(),
  role: faker.helpers.arrayElement(['owner', 'operator', 'viewer']),
  scopes: ['apps:read', 'enrollments:write'],
  ...overrides,
});

/** An app enrolled in the tenant. */
export const buildRaspAppRow = (overrides: Partial<ApiRaspAppRow> = {}): ApiRaspAppRow => ({
  path: faker.helpers.arrayElement(['wrapped', 'sdk'] as const),
  appId: `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
  platform: 'android',
  createdAt: faker.date.past().toISOString(),
  ...overrides,
});

/** An app with every field the list of apps shows, as the backend proposes to send it. */
export const buildRaspListedAppRow = (overrides: Partial<ApiRaspAppRow> = {}): ApiRaspAppRow => {
  const days = faker.helpers.multiple(() => faker.number.int({ min: 0, max: 400 }), { count: 7 });

  return {
    ...buildRaspAppRow(),
    name: faker.company.name(),
    iconUrl: null,
    production: { version: faker.system.semver(), status: 'protected' },
    policy: { version: faker.number.int({ min: 1, max: 90 }), rolloutPercent: 100 },
    detections: { total: days.reduce((sum, day) => sum + day, 0), days },
    lastActiveAt: faker.date.recent().toISOString(),
    ...overrides,
  };
};

/** The last day's detections, in total and for the apps a test names. */
export const buildRaspEventsDigest = (
  overrides: Partial<ApiRaspEventsDigest> = {}
): ApiRaspEventsDigest => ({
  detections24h: faker.number.int({ min: 1, max: 5000 }),
  blocked24h: faker.number.int({ min: 0, max: 500 }),
  blockedShare: faker.number.float({ min: 0, max: 1, fractionDigits: 2 }),
  devices24h: faker.number.int({ min: 1, max: 900 }),
  byApp: [],
  ...overrides,
});

type RaspAppOverviewOverrides = Partial<
  Omit<ApiRaspAppOverviewRow, 'metrics' | 'licence' | 'latestBuild' | 'currentPolicy'>
> & {
  metrics?: Partial<ApiRaspAppOverviewRow['metrics']>;
  licence?: Partial<ApiRaspAppOverviewRow['licence']>;
  latestBuild?: Partial<NonNullable<ApiRaspAppOverviewRow['latestBuild']>> | null;
  currentPolicy?: Partial<NonNullable<ApiRaspAppOverviewRow['currentPolicy']>> | null;
};

/**
 * One app's overview with a latest build and a current policy; a test that is
 * about an app without either passes `null` for it.
 */
export const buildRaspAppOverview = ({
  metrics,
  licence,
  latestBuild,
  currentPolicy,
  ...overrides
}: RaspAppOverviewOverrides = {}): ApiRaspAppOverviewRow => ({
  app: {
    appId: `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
    platform: 'android',
    createdAt: faker.date.past().toISOString(),
  },
  latestBuild:
    latestBuild === null
      ? null
      : {
          id: faker.string.uuid(),
          status: 'ok',
          carrier: 'wrapper',
          outputSha256: buildSha256(),
          profileRevision: faker.number.int({ min: 1, max: 20 }),
          provenanceState: 'derived',
          ...latestBuild,
        },
  sdkReceipt: null,
  currentPolicy:
    currentPolicy === null
      ? null
      : {
          version: faker.number.int({ min: 1, max: 30 }),
          rolloutPercent: faker.helpers.arrayElement([10, 50, 100]),
          signed: true,
          servedAt: null,
          ...currentPolicy,
        },
  licence: {
    state: 'active',
    operationVerdict: 'allowed',
    asOf: '2026-12-18T09:14:08Z',
    ...licence,
  },
  metrics: {
    acceptedDetections: faker.number.int({ min: 1, max: 5000 }),
    uniqueInstalls: faker.number.int({ min: 2, max: 900 }),
    observedDeniedEffects: null,
    from: '2026-12-17T09:14:00Z',
    to: '2026-12-18T09:14:00Z',
    source: 'events',
    complete: true,
    ...metrics,
  },
  asOf: new Date().toISOString(),
  ...overrides,
});

/** One wrap job of an app, as its builds list reports it. */
export const buildRaspAppBuildRow = (
  overrides: Partial<ApiRaspAppBuildRow> = {}
): ApiRaspAppBuildRow => ({
  id: faker.string.uuid(),
  status: 'ok',
  kind: 'wrap',
  sourceName: `${faker.word.noun()}-release.apk`,
  sourceSha256: buildSha256(),
  outputSha256: buildSha256(),
  profileRevision: faker.number.int({ min: 1, max: 20 }),
  profileRevisionHash: buildSha256(),
  createdAt: '2026-12-09T14:02:11Z',
  startedAt: null,
  finishedAt: null,
  provenanceState: 'derived',
  ...overrides,
});

/** A page of an app's wrap jobs. */
export const buildRaspAppBuildsPage = (
  overrides: Partial<ApiRaspAppBuildsPage> = {}
): ApiRaspAppBuildsPage => ({
  items: [buildRaspAppBuildRow()],
  nextCursor: null,
  asOf: new Date().toISOString(),
  ...overrides,
});

/** One build as the protect flow follows it, finished unless a test says otherwise. */
export const buildRaspBuildRow = (overrides: Partial<ApiRaspBuildRow> = {}): ApiRaspBuildRow => ({
  id: faker.string.uuid(),
  kind: 'wrap',
  status: 'ok',
  protectionMode: 'monitor',
  stages: [
    { name: 'upload', state: 'done' },
    { name: 'wrap', state: 'done' },
  ],
  sourceName: `${faker.word.noun()}-release.apk`,
  sourceSha256: buildSha256(),
  outputName: `${faker.word.noun()}-protected.apk`,
  outputSha256: buildSha256(),
  report: null,
  error: '',
  exitCode: 0,
  actor: faker.internet.email(),
  profile: '',
  profileId: '',
  createdAt: faker.date.recent().toISOString(),
  startedAt: null,
  finishedAt: faker.date.recent().toISOString(),
  profileRevision: 0,
  profileRevisionHash: '',
  ...overrides,
});

/** A protection profile a build can pin. */
export const buildRaspProfile = (
  overrides: Partial<ApiRaspProfileRow> = {}
): ApiRaspProfileRow => ({
  id: faker.string.uuid(),
  name: faker.word.words(2),
  description: faker.lorem.sentence(),
  protections: [],
  defaultResponses: {},
  isBaseline: false,
  owner: faker.internet.email(),
  assignedApps: faker.number.int({ min: 0, max: 5 }),
  revision: faker.number.int({ min: 1, max: 9 }),
  updatedAt: null,
  ...overrides,
});

/** One entry of an app's capability catalog. */
export const buildRaspCapabilityRow = (
  overrides: Partial<ApiRaspCapabilityRow> = {}
): ApiRaspCapabilityRow => ({
  id: `cap.${faker.word.noun()}_${faker.string.alpha({ length: 6, casing: 'lower' })}`,
  platform: 'android',
  carrier: 'wrapper',
  support: 'unverified',
  mode: 'detect',
  reason: faker.lorem.sentence(),
  minimumCoreVersion: null,
  buildId: null,
  evidenceRef: {
    source: faker.word.noun(),
    commit: faker.git.commitSha(),
    platforms: ['android'],
    preventedOn: [],
  },
  requiresHostHook: false,
  ...overrides,
});

/** An app's capability catalog, derived from a build. */
export const buildRaspCapabilities = (
  overrides: Partial<ApiRaspCapabilitiesRow> = {}
): ApiRaspCapabilitiesRow => ({
  items: [buildRaspCapabilityRow()],
  manifest: { present: false, reason: faker.lorem.sentence() },
  carrierState: 'derived',
  asOf: new Date().toISOString(),
  ...overrides,
});

/** An app's settings, as they are before anybody changes them. */
export const buildRaspAppSettings = (
  overrides: Partial<ApiRaspAppSettings> = {}
): ApiRaspAppSettings => ({
  protectedVia: null,
  sendEvents: true,
  sampleVpn: false,
  ...overrides,
});

/** A key a pipeline builds an app with, not used yet. */
export const buildRaspAppKey = (overrides: Partial<ApiRaspAppKeyRow> = {}): ApiRaspAppKeyRow => ({
  id: faker.string.uuid(),
  name: `${faker.word.noun()} ${faker.string.alpha(6)}`,
  start: `rasp_${faker.string.alphanumeric(7)}`,
  createdAt: faker.date.recent().toISOString(),
  createdBy: faker.internet.email(),
  lastUsedAt: null,
  ...overrides,
});
