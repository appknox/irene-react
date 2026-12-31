import { faker } from '@faker-js/faker';

import type {
  ApiRaspAppPolicy,
  ApiRaspCurrentPolicy,
  ApiRaspDefaultPolicy,
  ApiRaspLocaleTableRow,
  ApiRaspMessageEntryRow,
  ApiRaspPolicyActivityRow,
  ApiRaspPolicyPreview,
  ApiRaspPolicyResponseRow,
  ApiRaspPolicyVersionRow,
  ApiRaspThreatRow,
} from '@irene/api/services/rasp';

/** A threat of the catalog, in the category a test names. */
export const buildRaspThreat = (overrides: Partial<ApiRaspThreatRow> = {}): ApiRaspThreatRow => {
  const category = overrides.category ?? faker.helpers.arrayElement(['device', 'debug', 'net']);

  return {
    id: `${category}.${faker.string.alpha({ length: 10, casing: 'lower' })}`,
    category,
    defaultSeverity: faker.helpers.arrayElement(['HIGH', 'MEDIUM', 'LOW']),
    description: faker.lorem.sentence(),
    ...overrides,
  };
};

/** An app's live policy, with the rules a test names and nothing else. */
export const buildRaspCurrentPolicy = (
  overrides: Partial<ApiRaspCurrentPolicy> = {}
): ApiRaspCurrentPolicy => ({
  version: faker.number.int({ min: 1, max: 40 }),
  etag: faker.string.hexadecimal({ length: 16, prefix: '', casing: 'lower' }),
  rolloutPercent: faker.helpers.arrayElement([25, 50, 100]),
  document: { defaultAction: 'LOG', rules: {} },
  ...overrides,
});

/** One text of an app's message table. */
export const buildRaspMessageEntry = (
  overrides: Partial<ApiRaspMessageEntryRow> = {}
): ApiRaspMessageEntryRow => ({
  id: faker.string.uuid(),
  appId: `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
  language: 'en',
  key: `bank.warn.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
  text: faker.lorem.sentence(),
  ...overrides,
});

/** An app's locale table holding the texts a test names. */
export const buildRaspLocaleTable = (
  overrides: Partial<ApiRaspLocaleTableRow> = {}
): ApiRaspLocaleTableRow => ({
  version: 1,
  defaultLocale: 'en',
  locales: {},
  sha256: faker.string.hexadecimal({ length: 64, prefix: '', casing: 'lower' }),
  ...overrides,
});

/** The profile new apps start on. */
export const buildRaspDefaultPolicy = (
  overrides: Partial<ApiRaspDefaultPolicy> = {}
): ApiRaspDefaultPolicy => ({
  profileId: faker.string.uuid(),
  profileName: faker.word.words(2),
  revision: faker.number.int({ min: 1, max: 9 }),
  mode: 'monitor',
  ...overrides,
});

/** What a preview answers: the candidate it would store, with nothing beyond the document. */
export const buildRaspPolicyPreview = (
  command: Partial<ApiRaspPolicyPreview['theCommand']> = {}
): ApiRaspPolicyPreview => ({
  theCommand: {
    document: { defaultAction: 'LOG', rules: {} },
    candidateSha256: faker.string.hexadecimal({ length: 64, prefix: '', casing: 'lower' }),
    expectedVersion: faker.number.int({ min: 0, max: 40 }),
    expectedEtag: faker.string.hexadecimal({ length: 16, prefix: '', casing: 'lower' }),
    ...command,
  },
});

/** What one protection of an app does; it monitors every screen unless a test says otherwise. */
export const buildRaspPolicyResponse = (
  overrides: Partial<ApiRaspPolicyResponseRow> = {}
): ApiRaspPolicyResponseRow => ({
  id: `B${faker.string.numeric(6)}`,
  name: `${faker.word.noun()} ${faker.string.alpha(6)}`,
  module: 'device_security',
  description: faker.lorem.sentence(),
  response: 'monitor',
  softBlockAction: null,
  screens: [],
  ...overrides,
});

/** A policy that is live for everybody. */
export const buildRaspLivePolicy = (
  overrides: Partial<NonNullable<ApiRaspAppPolicy['policy']>> = {}
): NonNullable<ApiRaspAppPolicy['policy']> => ({
  version: faker.number.int({ min: 2, max: 40 }),
  status: 'active',
  rolloutPercent: 100,
  previousVersion: null,
  publishedAt: faker.date.recent().toISOString(),
  publishedBy: faker.internet.email(),
  ...overrides,
});

/** A request about an app's policy that nobody decided yet. */
export const buildRaspPolicyActivity = (
  overrides: Partial<ApiRaspPolicyActivityRow> = {}
): ApiRaspPolicyActivityRow => ({
  id: faker.string.uuid(),
  action: 'policy.publish',
  version: faker.number.int({ min: 2, max: 40 }),
  rolloutPercent: 10,
  rollbackFrom: null,
  requestedAt: faker.date.recent().toISOString(),
  requestedBy: faker.internet.email(),
  state: 'pending',
  decidedBy: '',
  decidedAt: null,
  ...overrides,
});

/** A version of an app's policy that a later one replaced. */
export const buildRaspPolicyVersion = (
  overrides: Partial<ApiRaspPolicyVersionRow> = {}
): ApiRaspPolicyVersionRow => ({
  version: faker.number.int({ min: 2, max: 40 }),
  status: 'replaced',
  rolloutPercent: 100,
  rollbackFrom: null,
  isFirst: false,
  changed: [],
  publishedAt: faker.date.recent().toISOString(),
  publishedBy: faker.internet.email(),
  approvedBy: faker.internet.email(),
  ...overrides,
});
