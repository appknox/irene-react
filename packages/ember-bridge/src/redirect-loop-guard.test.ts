import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberAttempt } from './redirect-loop-guard.ts';

const KEY = 'irene:test-handover';

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('rememberAttempt', () => {
  it('lets a path through the first time', () => {
    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);
  });

  it('refuses a second attempt at a path the first did not land on', () => {
    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);
    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(false);
  });

  it('lets a different path through while one is being attempted', () => {
    rememberAttempt(KEY, '/dashboard/projects');

    expect(rememberAttempt(KEY, '/dashboard/settings')).toBe(true);
  });

  it('lets a path through again once the attempt has had time to land', () => {
    vi.useFakeTimers();

    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);

    vi.advanceTimersByTime(5_001);

    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);
  });

  /* One key per direction, so neither app reads the other's attempt as its own. */
  it('keeps the attempts under one key out of another', () => {
    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);
    expect(rememberAttempt('irene:other-handover', '/dashboard/projects')).toBe(true);
  });

  it('lets a path through unguarded where storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage is blocked');
    });

    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);
    expect(rememberAttempt(KEY, '/dashboard/projects')).toBe(true);
  });
});
