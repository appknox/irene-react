import type {
  ApiScanWindowPreference,
  ApiScanWindowType,
} from '@irene/api/services/dast-automation';

/** Where the window starts when a specific time is first chosen. */
export const DEFAULT_START_TIME = '09:00';

/** Where the window ends when a specific time is first chosen. */
export const DEFAULT_END_TIME = '18:00';

/** The timezone the window is read in when a specific time is first chosen. */
export const DEFAULT_TIMEZONE = 'Europe/London';

/** How long after the last keystroke a typed time is saved. */
export const TIME_SAVE_DEBOUNCE_MS = 1000;

/**
 * Removes the seconds from a scan window's start or end.
 *
 * The endpoint accepts `HH:MM` and refuses anything finer.
 *
 * @param time - The boundary time, with or without seconds.
 * @returns The same time as `HH:MM`.
 */
export const removeScanWindowSeconds = (time: string) => time.slice(0, 5);

/**
 * Builds the window to save when the kind of window changes.
 *
 * A specific window needs a start, an end and a timezone: the server refuses one
 * that leaves any of them unset, so the first switch seeds whichever is missing.
 * Switching back clears all three.
 *
 * @param preference - The window as it is held now.
 * @param type - The kind of window chosen.
 * @returns The window to save.
 */
export function buildScanWindow(
  preference: ApiScanWindowPreference,
  type: ApiScanWindowType
): ApiScanWindowPreference {
  if (type === 'anytime') {
    return {
      scan_window_type: type,
      scan_window_start_at: null,
      scan_window_end_before: null,
      scan_window_timezone: '',
    };
  }

  return {
    scan_window_type: type,
    scan_window_start_at: preference.scan_window_start_at ?? DEFAULT_START_TIME,
    scan_window_end_before: preference.scan_window_end_before ?? DEFAULT_END_TIME,
    scan_window_timezone: preference.scan_window_timezone || DEFAULT_TIMEZONE,
  };
}
