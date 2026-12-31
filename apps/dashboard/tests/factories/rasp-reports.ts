import { faker } from '@faker-js/faker';

import type {
  ApiRaspReportApp,
  ApiRaspReportPeriod,
  ApiRaspReportRow,
} from '@irene/api/services/rasp';

/** A running report about every app, each Monday at eight in India. */
export const buildRaspReport = (overrides: Partial<ApiRaspReportRow> = {}): ApiRaspReportRow => ({
  id: faker.string.uuid(),
  revision: 1,
  name: `${faker.company.buzzNoun()} ${faker.string.alphanumeric(6)}`,
  appIds: [],
  cadence: 'weekly',
  weekday: 0,
  monthDay: '1',
  hour: 8,
  timezone: 'Asia/Kolkata',
  recipients: [faker.internet.email()],
  paused: false,
  ...overrides,
});

/** One app's figures, a quarter of its detections blocked. */
export const buildRaspReportApp = (
  overrides: Partial<ApiRaspReportApp> = {}
): ApiRaspReportApp => ({
  appId: `com.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
  platform: 'android',
  detections: 40,
  devicesAffected: 12,
  blocked: 10,
  blockedShare: 25,
  topDetection: 'device.root',
  ...overrides,
});

/** The week of 9 to 15 November 2026, quieter than the week before it. */
export const buildRaspReportPeriod = (
  overrides: Partial<ApiRaspReportPeriod> = {}
): ApiRaspReportPeriod => ({
  firstDay: '2026-11-09',
  lastDay: '2026-11-15',
  timezone: 'Asia/Kolkata',
  cadence: 'weekly',
  detections: 40,
  devicesAffected: 12,
  blocked: 10,
  blockedShare: 25,
  previous: {
    firstDay: '2026-11-02',
    lastDay: '2026-11-08',
    detections: 50,
    devicesAffected: 12,
    blocked: 10,
    blockedShare: 20,
  },
  buckets: Array.from({ length: 7 }, (_, day) => ({
    /* Midnight in India. */
    start: new Date(Date.UTC(2026, 10, 8 + day, 18, 30)).toISOString(),
    critical: day === 0 ? 30 : 0,
    high: 0,
    medium: day === 1 ? 10 : 0,
    low: 0,
  })),
  topDetections: [
    { detection: 'device.root', severity: 'critical', count: 30 },
    { detection: 'net.proxy', severity: 'medium', count: 10 },
  ],
  apps: [buildRaspReportApp()],
  ...overrides,
});
