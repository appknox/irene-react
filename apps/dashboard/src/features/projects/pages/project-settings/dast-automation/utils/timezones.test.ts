import { describe, expect, it } from 'vitest';

import {
  searchTimezones,
  timezoneOptions,
} from '@/features/projects/pages/project-settings/dast-automation/utils/timezones';

describe('timezoneOptions', () => {
  it('names every timezone by region, city and offset from UTC', () => {
    const kolkata = timezoneOptions().find((option) => option.value === 'Asia/Kolkata');

    expect(kolkata?.label).toBe('India Time – Mumbai (GMT+5:30)');
  });

  it('writes an offset west of UTC with its sign', () => {
    const buenosAires = timezoneOptions().find(
      (option) => option.value === 'America/Argentina/Buenos_Aires'
    );

    expect(buenosAires?.label).toContain('(GMT-3:00)');
  });

  it('shortens a label the trigger has no room for, and leaves a short one alone', () => {
    const shortened = timezoneOptions().find((option) => option.label.length > 38);
    const whole = timezoneOptions().find((option) => option.label.length <= 38);

    expect(shortened?.truncatedLabel).toContain('...');
    expect(shortened?.truncatedLabel.length).toBeLessThan(shortened?.label.length ?? 0);
    expect(whole?.truncatedLabel).toBe(whole?.label);
  });

  it('works the list out once and holds it', () => {
    expect(timezoneOptions()).toBe(timezoneOptions());
  });
});

describe('searchTimezones', () => {
  it('answers with every timezone where nothing was typed', () => {
    expect(searchTimezones('')).toStrictEqual(timezoneOptions());
  });

  it('narrows to the timezones whose name holds what was typed, whatever its case', () => {
    const found = searchTimezones('kolkata');

    expect(found.length).toBeGreaterThan(0);
    expect(found.every((option) => /kolkata/i.test(`${option.label}${option.value}`))).toBe(true);
  });

  it('narrows by IANA id as well as by name', () => {
    expect(searchTimezones('Europe/London').map((option) => option.value)).toContain(
      'Europe/London'
    );
  });

  it('answers with nothing where no timezone holds what was typed', () => {
    expect(searchTimezones('nowhere-at-all')).toStrictEqual([]);
  });
});
