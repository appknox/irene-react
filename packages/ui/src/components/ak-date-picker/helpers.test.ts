import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
  AK_DATE_QUICK_SELECTS,
  monthGrid,
  resolveQuickSelects,
} from '@irene/ui/ak-date-picker/helpers';

describe('resolveQuickSelects', () => {
  it('names each span the caller asked for, in the order asked', () => {
    const resolved = resolveQuickSelects(['last30Days', 'last7Days']);

    expect(resolved.map((option) => option.key)).toEqual(['last30Days', 'last7Days']);
    expect(resolved.map((option) => option.label)).toEqual(['Last 30 days', 'Last 7 days']);
  });

  it('leaves out a key no span is known by', () => {
    expect(resolveQuickSelects(['last7Days', 'sinceTheFirstScan'])).toHaveLength(1);
  });

  it('offers nothing where nothing was asked for', () => {
    expect(resolveQuickSelects([])).toEqual([]);
  });
});

describe('the spans offered outright', () => {
  const today = dayjs().startOf('day');

  it.each([
    ['last7Days', 6, 'days'],
    ['last30Days', 29, 'days'],
  ] as const)('ends %s today and counts back to its first day', (key, back, unit) => {
    const { start, end } = AK_DATE_QUICK_SELECTS[key].range();

    expect(dayjs(end).isSame(today, 'day')).toBe(true);
    expect(dayjs(start).isSame(today.subtract(back, unit), 'day')).toBe(true);
  });

  it.each([
    ['last3Months', 3],
    ['last6Months', 6],
  ] as const)('counts %s back by whole months and keeps today', (key, months) => {
    const { start, end } = AK_DATE_QUICK_SELECTS[key].range();

    expect(dayjs(end).isSame(today, 'day')).toBe(true);
    expect(dayjs(start).isSame(today.subtract(months, 'months').add(1, 'day'), 'day')).toBe(true);
  });

  it('counts the last year back to the day after this one a year ago', () => {
    const { start, end } = AK_DATE_QUICK_SELECTS.lastYear.range();

    expect(dayjs(end).isSame(today, 'day')).toBe(true);
    expect(dayjs(start).isSame(today.subtract(1, 'year').add(1, 'day'), 'day')).toBe(true);
  });

  /* Read when the span is chosen, so one chosen tomorrow ends tomorrow. */
  it('starts each span at midnight, so the whole first day is in it', () => {
    const { start, end } = AK_DATE_QUICK_SELECTS.last7Days.range();

    expect(dayjs(start).format('HH:mm:ss')).toBe('00:00:00');
    expect(dayjs(end).format('HH:mm:ss')).toBe('00:00:00');
  });
});

describe('monthGrid', () => {
  const MID_FEBRUARY = new Date('2026-02-12T00:00:00.000Z');

  it('draws six whole weeks', () => {
    expect(monthGrid(MID_FEBRUARY)).toHaveLength(42);
  });

  it('starts on the Sunday of the week the month opens in', () => {
    const [first] = monthGrid(MID_FEBRUARY);

    expect(dayjs(first).day()).toBe(0);
    expect(dayjs(first).isAfter(dayjs(MID_FEBRUARY).startOf('month'))).toBe(false);
  });

  it('runs one day at a time, so no day is missed or drawn twice', () => {
    const grid = monthGrid(MID_FEBRUARY);
    const days = new Set(grid.map((day) => dayjs(day).format('YYYY-MM-DD')));

    expect(days.size).toBe(42);
    expect(dayjs(grid.at(-1)).diff(grid[0], 'day')).toBe(41);
  });

  it('holds every day of the month it is asked for', () => {
    const days = monthGrid(MID_FEBRUARY).map((day) => dayjs(day).format('YYYY-MM-DD'));

    expect(days).toContain('2026-02-01');
    expect(days).toContain('2026-02-28');
  });
});
