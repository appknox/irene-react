import { describe, expect, it } from 'vitest';

import { buildRaspReportPeriod } from '@tests/factories/rasp-reports';

import { addRecipients, daysText, describeReportBar, isFullAddress, scheduleText } from './utils';

const SCHEDULE = { cadence: 'weekly', weekday: 6, monthDay: '15', hour: 8 } as const;

describe('scheduleText', () => {
  it.each([
    [{ ...SCHEDULE, cadence: 'daily' as const, hour: 17 }, 'Daily, 17:00'],
    [SCHEDULE, 'Weekly, Sunday, 08:00'],
    [{ ...SCHEDULE, weekday: 0 }, 'Weekly, Monday, 08:00'],
    [{ ...SCHEDULE, cadence: 'monthly' as const }, 'Monthly, 15th, 08:00'],
    [
      { ...SCHEDULE, cadence: 'monthly' as const, monthDay: 'last' as const },
      'Monthly, Last day, 08:00',
    ],
  ])('says %o as "%s"', (schedule, text) => {
    expect(scheduleText(schedule)).toBe(text);
  });
});

describe('daysText', () => {
  it.each([
    ['2026-11-15', '2026-11-15', '15 Nov'],
    ['2026-11-09', '2026-11-15', '9 – 15 Nov'],
    ['2026-10-31', '2026-11-29', '31 Oct – 29 Nov'],
  ])('names %s to %s as "%s"', (first, last, text) => {
    expect(daysText(first, last)).toBe(text);
  });
});

describe('describeReportBar', () => {
  const bucket = { start: '2026-11-14T21:30:00Z', critical: 0, high: 0, medium: 0, low: 0 };

  it('names the hours of a day in the time zone of the report', () => {
    const period = buildRaspReportPeriod({
      cadence: 'daily',
      firstDay: '2026-11-15',
      lastDay: '2026-11-15',
    });

    expect(describeReportBar(period, bucket, 1)).toEqual({ label: '03:00', span: '15 Nov 03:00' });
  });

  it('names the days of a week', () => {
    expect(describeReportBar(buildRaspReportPeriod(), bucket, 6)).toEqual({
      label: '15 Nov',
      span: '15 Nov',
    });
  });

  it('ends the last week of a month with the month', () => {
    const period = buildRaspReportPeriod({
      cadence: 'monthly',
      firstDay: '2026-10-01',
      lastDay: '2026-10-31',
    });

    expect(describeReportBar(period, bucket, 0).span).toBe('1 – 7 Oct');
    expect(describeReportBar(period, bucket, 4).span).toBe('29 – 31 Oct');
  });
});

describe('isFullAddress', () => {
  it.each(['ana@example.com', 'ana.b+c@mail.example.co.in'])('takes %s', (text) => {
    expect(isFullAddress(text)).toBe(true);
  });

  it.each(['ana', 'ana@example', '@example.com', 'ana@example..com', 'a@b@example.com'])(
    'refuses %s',
    (text) => {
      expect(isFullAddress(text)).toBe(false);
    }
  );
});

describe('addRecipients', () => {
  it('splits on spaces, commas and semicolons, and keeps each address once', () => {
    expect(addRecipients(['a@x.com'], ' b@x.com, A@X.com;c@x.com\nb@x.com ')).toEqual([
      'a@x.com',
      'b@x.com',
      'c@x.com',
    ]);
  });
});
