import { faker } from '@faker-js/faker';

import type {
  ApiRaspEventRow,
  ApiRaspEventsPage,
  ApiRaspPatternRow,
  ApiRaspPatternsPage,
} from '@irene/api/services/rasp';

/** A threat id as the wire names one, e.g. `frida` or `tamper.signature_mismatch`. */
const buildThreatId = () =>
  `${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`;

/** An app id as the tenant enrols one. */
const buildAppId = () =>
  `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`;

/** One event a device reported, with every field a threat is shown with. */
export const buildRaspEventRow = (overrides: Partial<ApiRaspEventRow> = {}): ApiRaspEventRow => ({
  seq: faker.number.int({ min: 1, max: 100_000 }),
  appId: buildAppId(),
  action: faker.helpers.arrayElement(['TERMINATE', 'RESTRICT', 'WARN', 'LOG']),
  buildId: `b-${faker.string.alphanumeric({ length: 10, casing: 'lower' })}`,
  eventId: `evt_${faker.string.alphanumeric({ length: 13, casing: 'lower' })}`,
  category: faker.word.noun(),
  evidence: { signature: faker.word.noun(), port: faker.internet.port() },
  severity: faker.helpers.arrayElement(['critical', 'high', 'medium', 'low']),
  threatId: buildThreatId(),
  installId: `inst_${faker.string.hexadecimal({ length: 16, prefix: '', casing: 'lower' })}`,
  osVersion: `Android ${faker.number.int({ min: 10, max: 15 })}`,
  riskScore: faker.number.int({ min: 0, max: 100 }),
  timestamp: faker.date.recent().toISOString(),
  ...overrides,
});

/** A page of the event stream holding the events a test names. */
export const buildRaspEventsPage = (
  overrides: Partial<ApiRaspEventsPage> = {}
): ApiRaspEventsPage => {
  const events = overrides.events ?? [buildRaspEventRow(), buildRaspEventRow()];

  return {
    events,
    total: events.length,
    totalKind: 'exact',
    ...overrides,
  };
};

/** A pattern clustered from the events of a window. */
export const buildRaspPatternRow = (
  overrides: Partial<ApiRaspPatternRow> = {}
): ApiRaspPatternRow => ({
  id: faker.string.uuid(),
  title: faker.lorem.sentence({ min: 4, max: 8 }),
  severity: faker.helpers.arrayElement(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  count: faker.number.int({ min: 20, max: 500 }),
  deviceCount: faker.number.int({ min: 1, max: 300 }),
  firstSeen: faker.date.recent({ days: 2 }).toISOString(),
  lastSeen: faker.date.recent().toISOString(),
  drillFilter: {
    threatId: buildThreatId(),
    appId: buildAppId(),
    toolSignature: faker.helpers.arrayElement([null, faker.word.noun()]),
  },
  ...overrides,
});

/** The patterns of a window, with the threshold and labelling the server sent. */
export const buildRaspPatternsPage = (
  overrides: Partial<ApiRaspPatternsPage> = {}
): ApiRaspPatternsPage => ({
  patterns: [buildRaspPatternRow()],
  windowHours: 24,
  threshold: faker.number.int({ min: 2, max: 30 }),
  labelling: `clustered by ${faker.word.noun()} and ${faker.word.noun()}`,
  note: faker.lorem.sentence(),
  ...overrides,
});
