import { describe, expect, it } from 'vitest';

import {
  buildScanWindow,
  DEFAULT_END_TIME,
  DEFAULT_START_TIME,
  DEFAULT_TIMEZONE,
  removeScanWindowSeconds,
} from '@/features/projects/pages/project-settings/dast-automation/utils/scan-window';

import { buildScanWindowPreference } from '@tests/factories';

describe('removeScanWindowSeconds', () => {
  it('keeps the hours and minutes a time field holds', () => {
    expect(removeScanWindowSeconds('09:30')).toBe('09:30');
  });

  it('drops the seconds a browser adds', () => {
    expect(removeScanWindowSeconds('09:30:45')).toBe('09:30');
  });
});

describe('buildScanWindow', () => {
  it('clears both times and the timezone where a scan may run at any hour', () => {
    const anytime = buildScanWindow(
      buildScanWindowPreference({
        scan_window_type: 'specific_time',
        scan_window_start_at: '09:00',
        scan_window_end_before: '18:00',
        scan_window_timezone: 'Asia/Kolkata',
      }),
      'anytime'
    );

    expect(anytime).toStrictEqual({
      scan_window_type: 'anytime',
      scan_window_start_at: null,
      scan_window_end_before: null,
      scan_window_timezone: '',
    });
  });

  it('seeds every part the server refuses to leave unset', () => {
    const specific = buildScanWindow(
      buildScanWindowPreference({
        scan_window_type: 'anytime',
        scan_window_start_at: null,
        scan_window_end_before: null,
        scan_window_timezone: '',
      }),
      'specific_time'
    );

    expect(specific).toStrictEqual({
      scan_window_type: 'specific_time',
      scan_window_start_at: DEFAULT_START_TIME,
      scan_window_end_before: DEFAULT_END_TIME,
      scan_window_timezone: DEFAULT_TIMEZONE,
    });
  });

  it('keeps the times and timezone already held', () => {
    const held = buildScanWindowPreference({
      scan_window_type: 'anytime',
      scan_window_start_at: '07:15',
      scan_window_end_before: '21:45',
      scan_window_timezone: 'Asia/Kolkata',
    });

    expect(buildScanWindow(held, 'specific_time')).toStrictEqual({
      scan_window_type: 'specific_time',
      scan_window_start_at: '07:15',
      scan_window_end_before: '21:45',
      scan_window_timezone: 'Asia/Kolkata',
    });
  });
});
