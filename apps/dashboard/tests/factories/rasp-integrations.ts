import { faker } from '@faker-js/faker';

import type {
  ApiRaspDeliveryRow,
  ApiRaspIntegrationRow,
  ApiRaspIntegrationSummary,
} from '@irene/api/services/rasp';

/** A webhook that takes every detection. */
export const buildRaspWebhook = (
  overrides: Partial<ApiRaspIntegrationRow> = {}
): ApiRaspIntegrationRow => ({
  id: faker.string.uuid(),
  kind: 'webhook',
  name: `${faker.company.buzzNoun()} ${faker.string.alphanumeric(4)}`,
  url: `https://${faker.internet.domainName()}/hook`,
  index: '',
  state: 'active',
  status: 'active',
  settingsRevision: 1,
  appIds: [],
  minSeverity: 'low',
  includeIds: true,
  failures: 0,
  delivered: faker.number.int({ min: 1, max: 50_000 }),
  lastAttemptAt: faker.date.recent().toISOString(),
  lastErrorClass: '',
  lastStatusCode: null,
  failingSince: null,
  createdAt: faker.date.past().toISOString(),
  createdBy: 'ana@example.com',
  pausedAt: null,
  pausedBy: null,
  ...overrides,
});

/** The organization's Splunk, taking every detection. */
export const buildRaspSplunk = (overrides: Partial<ApiRaspIntegrationRow> = {}) =>
  buildRaspWebhook({
    kind: 'splunk',
    name: 'Splunk',
    url: 'https://splunk.example.com:8088/services/collector',
    ...overrides,
  });

/** An event an integration accepted. */
export const buildRaspDelivery = (
  overrides: Partial<ApiRaspDeliveryRow> = {}
): ApiRaspDeliveryRow => ({
  id: faker.string.uuid(),
  eventId: faker.number.int({ min: 1, max: 1_000_000 }),
  deviceEventId: faker.string.hexadecimal({ length: 32, prefix: '' }),
  detection: 'device.root',
  appId: 'com.example.wallet',
  state: 'delivered',
  attempts: 1,
  nextAttemptAt: null,
  deliveredAt: faker.date.recent().toISOString(),
  lastErrorClass: '',
  latencyMs: null,
  lastStatusCode: null,
  createdAt: faker.date.recent().toISOString(),
  ...overrides,
});

/** The last 24 hours of an integration: twelve steps, all empty but those given. */
export const buildRaspIntegrationSummary = (
  steps: Array<Partial<ApiRaspIntegrationSummary['slots'][number]>> = [{ delivered: 3 }]
): ApiRaspIntegrationSummary => {
  const slots = Array.from({ length: 12 }, (_, at) => ({
    start: new Date(Date.UTC(2026, 11, 30, at * 2)).toISOString(),
    delivered: 0,
    waiting: 0,
    failed: 0,
    ...steps[at],
  }));

  const sum = (status: 'delivered' | 'waiting' | 'failed') =>
    slots.reduce((total, slot) => total + slot[status], 0);

  return {
    delivered: sum('delivered'),
    waiting: sum('waiting'),
    failed: sum('failed'),
    lastDeliveredAt: sum('delivered') > 0 ? faker.date.recent().toISOString() : null,
    slots,
  };
};
