import { faker } from '@faker-js/faker';

import type {
  ApiRaspDeliveriesRow,
  ApiRaspDeliveryRow,
  ApiRaspIntegrationRow,
  ApiRaspReportRow,
} from '@irene/api/services/rasp';

/** A sink that is delivering: active, with no failures and no last error. */
export const buildRaspSink = (
  overrides: Partial<ApiRaspIntegrationRow> = {}
): ApiRaspIntegrationRow => ({
  id: faker.string.uuid(),
  kind: faker.helpers.arrayElement(['webhook', 'splunk', 'sentinel', 'slack']),
  name: `${faker.company.buzzNoun()} relay`,
  url: faker.internet.url(),
  state: 'active',
  failures: 0,
  delivered: faker.number.int({ min: 1, max: 50_000 }),
  lastError: '',
  lastAttemptAt: faker.date.recent().toISOString(),
  ...overrides,
});

/** A sink that paused itself after failing, with the error it last met. */
export const buildRaspPausedSink = (
  overrides: Partial<ApiRaspIntegrationRow> = {}
): ApiRaspIntegrationRow =>
  buildRaspSink({
    state: 'paused',
    failures: faker.number.int({ min: 1, max: 50 }),
    lastError: `receiver_5xx: ${faker.lorem.words(3)}`,
    ...overrides,
  });

/** One row of a sink's outbox. */
export const buildRaspDelivery = (
  overrides: Partial<ApiRaspDeliveryRow> = {}
): ApiRaspDeliveryRow => ({
  id: faker.string.uuid(),
  eventId: faker.number.int({ min: 1, max: 1_000_000 }),
  state: 'delivered',
  attempts: faker.number.int({ min: 1, max: 6 }),
  nextAttemptAt: null,
  deliveredAt: faker.date.recent().toISOString(),
  lastErrorClass: '',
  latencyMs: null,
  lastStatusCode: null,
  createdAt: faker.date.recent().toISOString(),
  ...overrides,
});

/** A page of a sink's outbox, with the count in every state. */
export const buildRaspDeliveriesPage = (
  overrides: Partial<ApiRaspDeliveriesRow> = {}
): ApiRaspDeliveriesRow => ({
  items: [buildRaspDelivery()],
  nextCursor: null,
  asOf: new Date().toISOString(),
  counts: {
    pending: faker.number.int({ min: 0, max: 20 }),
    delivered: faker.number.int({ min: 1, max: 5000 }),
    dead: faker.number.int({ min: 0, max: 20 }),
    dropped: faker.number.int({ min: 0, max: 20 }),
  },
  ...overrides,
});

/** A scheduled report that has been sent. */
export const buildRaspReport = (overrides: Partial<ApiRaspReportRow> = {}): ApiRaspReportRow => ({
  id: faker.string.uuid(),
  name: faker.lorem.words(3),
  appIds: [],
  platforms: [],
  cadence: faker.helpers.arrayElement(['daily', 'weekly', 'monthly']),
  recipients: [faker.internet.email()],
  format: 'csv',
  lastSentAt: faker.date.recent().toISOString(),
  ...overrides,
});
