import { describe, expect, it } from 'vitest';

import { toRaspAppListItem } from '@irene/api/services/rasp';

import { buildRaspAppRow } from '../../../tests/factories/rasp';

describe('toRaspAppListItem', () => {
  it('leaves null whatever rasp-api does not send yet, and dates the app from its enrolment', () => {
    const row = buildRaspAppRow({ path: undefined });

    expect(toRaspAppListItem(row)).toEqual({
      id: `${row.appId}:${row.platform}`,
      name: null,
      packageName: row.appId,
      platform: row.platform,
      iconUrl: null,
      protectedVia: null,
      production: null,
      policy: null,
      dailyDetections: null,
      lastActiveAt: row.createdAt,
    });
  });

  it('carries every proposed field once it is sent', () => {
    const sent = {
      name: 'NovaPay',
      iconUrl: 'https://example.com/icon.png',
      production: { version: '4.8.1', status: 'protected' as const },
      policy: { version: 37, rolloutPercent: 25 },
      lastActiveAt: '2026-12-24T09:30:00Z',
    };

    const days = [12, 9, 30, 21, 18, 22, 16];
    const row = buildRaspAppRow({ ...sent, detections: { total: 128, days } });

    expect(toRaspAppListItem(row)).toMatchObject({ ...sent, dailyDetections: days });
  });

  it.each([
    ['wrapped', 'wrapper'],
    ['sdk', 'sdk'],
    ['unknown', null],
  ] as const)('reads an app recorded as %s as protected via %s', (path, protectedVia) => {
    expect(toRaspAppListItem(buildRaspAppRow({ path }))).toMatchObject({ protectedVia });
  });

  it('identifies the same app on two platforms apart', () => {
    const android = buildRaspAppRow({ platform: 'android' });

    expect(toRaspAppListItem(android).id).not.toBe(
      toRaspAppListItem({ ...android, platform: 'ios' }).id
    );
  });
});
