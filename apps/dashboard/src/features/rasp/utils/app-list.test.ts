import { describe, expect, it } from 'vitest';

import {
  narrowRaspApps,
  raspAppDisplayName,
  totalRaspDetections,
} from '@/features/rasp/utils/app-list';

import { toRaspAppListItem, type ApiRaspAppRow } from '@irene/api/services/rasp';
import { buildRaspAppRow } from '@tests/factories';

const NO_FILTERS = { query: '', platform: '', protectedVia: '' };

const buildItem = (overrides: Partial<ApiRaspAppRow> = {}) =>
  toRaspAppListItem(buildRaspAppRow(overrides));

describe('narrowRaspApps', () => {
  it('puts the app that was active last first', () => {
    const older = buildItem({ lastActiveAt: '2026-12-01T00:00:00Z' });
    const newer = buildItem({ lastActiveAt: '2026-12-20T00:00:00Z' });

    expect(narrowRaspApps([older, newer], NO_FILTERS)).toEqual([newer, older]);
  });

  it('finds an app by part of its name or its package, whatever the case and the spaces around', () => {
    const wallet = buildItem({ name: 'NovaPay', appId: 'com.example.wallet' });
    const other = buildItem({ name: 'Fleet', appId: 'com.example.trucks' });

    expect(narrowRaspApps([wallet, other], { ...NO_FILTERS, query: ' novap ' })).toEqual([wallet]);
    expect(narrowRaspApps([wallet, other], { ...NO_FILTERS, query: 'WALLET' })).toEqual([wallet]);
  });

  it('holds an app to every filter at once', () => {
    const match = buildItem({ platform: 'ios', path: 'sdk' });
    const wrongPlatform = buildItem({ platform: 'android', path: 'sdk' });
    const wrongPath = buildItem({ platform: 'ios', path: 'wrapped' });

    expect(
      narrowRaspApps([match, wrongPlatform, wrongPath], {
        query: match.packageName,
        platform: 'ios',
        protectedVia: 'sdk',
      })
    ).toEqual([match]);
  });
});

describe('raspAppDisplayName', () => {
  it('names an app without a name by its package', () => {
    const app = buildItem({ name: null });

    expect(raspAppDisplayName(app)).toBe(app.packageName);
  });
});

describe('totalRaspDetections', () => {
  it('is the sum of the days, and 0 when nothing was detected', () => {
    expect(totalRaspDetections([12, 9, 30, 21, 18, 22, 16])).toBe(128);
    expect(totalRaspDetections([0, 0, 0, 0, 0, 0, 0])).toBe(0);
  });
});
