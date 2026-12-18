import { faker } from '@faker-js/faker';

import type {
  ApiRaspApprovalRow,
  ApiRaspHealthRow,
  ApiRaspInstallRow,
  ApiRaspQuarantineRow,
  ApiRaspQuarantineSummary,
  ApiRaspRiskPage,
  ApiRaspRiskRow,
  ApiRaspTenantReadiness,
} from '@irene/api/services/rasp';

/** An install id as rasp-api reports one: a salted hash, never a hardware identifier. */
const buildInstallId = () =>
  `inst_${faker.string.hexadecimal({ length: 32, prefix: '', casing: 'lower' })}`;

/** One install of a protected app, registered unless a test pins its state. */
export const buildRaspInstallRow = (
  overrides: Partial<ApiRaspInstallRow> = {}
): ApiRaspInstallRow => ({
  id: faker.string.uuid(),
  installId: buildInstallId(),
  appId: `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
  state: 'registered',
  algorithm: 'sha256-salted',
  platform: faker.helpers.arrayElement(['android', 'ios']),
  appVersion: faker.system.semver(),
  policyVersionServed: faker.number.int({ min: 1, max: 30 }),
  firstSeenAt: faker.date.past().toISOString(),
  lastSeenAt: faker.date.recent().toISOString(),
  ...overrides,
});

/** One install's risk score, below the risky band unless a test pins it. */
export const buildRaspRiskRow = (overrides: Partial<ApiRaspRiskRow> = {}): ApiRaspRiskRow => ({
  installPk: faker.string.uuid(),
  installId: buildInstallId(),
  riskScore: faker.number.int({ min: 0, max: 39 }),
  risky: false,
  severityMax: faker.helpers.arrayElement(['low', 'medium', 'high']),
  events: faker.number.int({ min: 1, max: 9 }),
  lastSeenDays: faker.number.int({ min: 0, max: 14 }),
  ...overrides,
});

/** The risk read: the scores a test names, and the formula rasp-api serves beside them. */
export const buildRaspRiskPage = (overrides: Partial<ApiRaspRiskPage> = {}): ApiRaspRiskPage => ({
  installs: [],
  formula: {
    weights: {
      severity: faker.number.float({ min: 0.3, max: 0.6, fractionDigits: 1 }),
      repetition: faker.number.float({ min: 0.1, max: 0.3, fractionDigits: 1 }),
      recency: faker.number.float({ min: 0.1, max: 0.2, fractionDigits: 1 }),
    },
    decayHalfLifeDays: faker.number.int({ min: 3, max: 14 }),
    riskyWhen: `score >= 70 or events >= ${faker.number.int({ min: 5, max: 20 })} in window`,
  },
  note: faker.lorem.sentence({ min: 4, max: 8 }).replace(/\.$/, ''),
  ...overrides,
});

/** The approval a revoke or restore request opens, waiting for a second operator. */
export const buildRaspApprovalRow = (
  overrides: Partial<ApiRaspApprovalRow> = {}
): ApiRaspApprovalRow => ({
  id: `apr-${faker.number.int({ min: 1000, max: 9999 })}`,
  action: 'install.revoke',
  payload: {},
  requestedBy: faker.internet.email(),
  decidedBy: '',
  state: 'pending',
  requestedAt: faker.date.recent().toISOString(),
  decidedAt: null,
  ...overrides,
});

/** One refused install, its body a batch of reports unless a test pins the payload. */
export const buildRaspQuarantineRow = (
  overrides: Partial<ApiRaspQuarantineRow> = {}
): ApiRaspQuarantineRow => ({
  installId: buildInstallId(),
  reasonCode: faker.helpers.arrayElement(['cert_mismatch', 'install_unknown', 'install_revoked']),
  payload: {
    body: JSON.stringify(
      Array.from({ length: faker.number.int({ min: 1, max: 6 }) }, () => ({
        eventId: faker.string.uuid(),
      }))
    ),
  },
  receivedAt: faker.date.recent().toISOString(),
  ...overrides,
});

/** The quarantine summary as rasp-api's quarantine service answers it: counts by reason. */
export const buildRaspQuarantineSummary = (
  overrides: Partial<ApiRaspQuarantineSummary> = {}
): ApiRaspQuarantineSummary => ({
  counts: {
    cert_mismatch: faker.number.int({ min: 5, max: 20 }),
    install_unknown: faker.number.int({ min: 1, max: 4 }),
  },
  ...overrides,
});

/** The fleet's operational signals, the reporting and silent installs adding up to the registered. */
export const buildRaspHealth = (overrides: Partial<ApiRaspHealthRow> = {}): ApiRaspHealthRow => {
  const reporting = faker.number.int({ min: 100, max: 5000 });
  const silent = faker.number.int({ min: 1, max: 99 });

  return {
    label: 'operational signals, not attacks',
    installsRegistered: reporting + silent,
    installsReporting24h: reporting,
    installsSilent24h: silent,
    telemetryGaps: faker.number.int({ min: 0, max: 99 }),
    policyVersionsServed: faker.number.int({ min: 1, max: 5 }),
    events24h: faker.number.int({ min: 1000, max: 90_000 }),
    computedAt: faker.date.recent().toISOString(),
    ...overrides,
  };
};

/** A tenant that is active and holds its policy signing key, unless a test pins otherwise. */
export const buildRaspTenantReadiness = (
  overrides: Partial<ApiRaspTenantReadiness> = {}
): ApiRaspTenantReadiness => ({
  slug: faker.internet.domainWord(),
  name: faker.company.name(),
  state: 'active',
  signingKeyReady: true,
  ...overrides,
});
