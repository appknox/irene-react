import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { buildRaspThreatBucket } from '@tests/factories/rasp-threats';

import {
  axisTop,
  bucketTotal,
  describeBucket,
  describeEvidence,
  osName,
  RASP_DETECTIONS,
  raspDetectionName,
  threatChange,
} from './utils';

describe('raspDetectionName', () => {
  it('names every detection a phone can report', () => {
    const names = RASP_DETECTIONS.map(raspDetectionName);

    expect(names).not.toContain('');
    expect(names.filter((name) => name.includes('rasp.threats'))).toEqual([]);
    expect(new Set(names).size).toBe(RASP_DETECTIONS.length);
    expect(raspDetectionName('device.root')).toBe(akMT('rasp.threats.detection.device_root'));
  });

  it('shows the ID of a detection it does not know', () => {
    expect(raspDetectionName('future.threat')).toBe('future.threat');
  });
});

describe('threatChange', () => {
  it('gives a count its change in percent, a rise being bad news', () => {
    expect(threatChange(150, 100)).toEqual({ label: '+50%', tone: 'worse' });
    expect(threatChange(75, 100)).toEqual({ label: '−25%', tone: 'better' });
  });

  it('gives a share its change in points', () => {
    const share = { isShare: true, isMoreBetter: true };

    expect(threatChange(42.5, 40, share)).toEqual({ label: '+2.5 pts', tone: 'better' });
    expect(threatChange(0, 40, share)).toEqual({ label: '−40 pts', tone: 'worse' });
    expect(threatChange(5, 0, share)).toEqual({ label: '+5 pts', tone: 'better' });
  });

  it('calls no change neither good nor bad', () => {
    expect(threatChange(100, 100)).toEqual({ label: '0%', tone: 'same' });
  });

  it.each([
    [null, 5],
    [5, null],
    [5, undefined],
    [5, 0],
  ])('has nothing to say of %s against %s', (now, before) => {
    expect(threatChange(now, before)).toBeUndefined();
  });
});

describe('axisTop', () => {
  it.each([
    [0, 2],
    [2, 2],
    [3, 4],
    [5, 10],
    [11, 20],
    [38, 40],
    [47, 50],
    [51, 100],
    [100, 100],
    [2100, 4000],
  ])('puts %i under %i', (tallest, top) => {
    expect(axisTop(tallest)).toBe(top);
  });
});

it('adds a bar up from its severities', () => {
  const bucket = buildRaspThreatBucket({ critical: 1, high: 2, medium: 3, low: 4 });

  expect(bucketTotal(bucket)).toBe(10);
});

it('reads evidence as words, nested values as JSON', () => {
  expect(describeEvidence({ readFrom: 'maps', port: 27042, seen: ['a'] })).toBe(
    'read from: maps · port: 27042 · seen: ["a"]'
  );
});

describe('osName', () => {
  it.each([
    ['android', '17', `${akMT('android')} 17`],
    ['ios', '27.2', `${akMT('iOS')} 27.2`],
    ['ios', 'iOS 27.2', 'iOS 27.2'],
    ['android', null, null],
  ])('names %s %s as %s', (platform, version, name) => {
    expect(osName(platform, version)).toBe(name);
  });
});

describe('describeBucket', () => {
  it('names an hour by when it starts', () => {
    const start = dayjs('2026-12-30T17:00:00').toISOString();

    expect(describeBucket(start, 1)).toEqual({ label: '17:00', span: '30 Dec 17:00' });
  });

  it('names 24 hours by the day they end in, and states the span', () => {
    const start = dayjs('2026-12-30T17:00:00').toISOString();

    expect(describeBucket(start, 24)).toEqual({
      label: '31 Dec',
      span: '30 Dec 17:00 – 31 Dec 17:00',
    });
  });

  it('keeps the last bar on today while the hour it ends in is still to come', () => {
    const start = dayjs('2026-12-30T00:00:00').toISOString();

    expect(describeBucket(start, 24).label).toBe('30 Dec');
  });
});
