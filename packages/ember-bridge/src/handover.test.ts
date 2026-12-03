import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/* Reimported per case: whether handovers are on is module state. */
async function loadHandover() {
  vi.resetModules();

  return import('./handover.ts');
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* The retry guard the two directions share is covered in redirect-loop-guard.test.ts. */
describe('startEmberHandover', () => {
  it('claims nothing until handovers are enabled', async () => {
    const { startEmberHandover } = await loadHandover();

    expect(startEmberHandover('/dashboard/projects')).toBeUndefined();
  });

  it('claims a path the Ember app owns once enabled', async () => {
    const { startEmberHandover, enableEmberHandover } = await loadHandover();

    enableEmberHandover();

    expect(startEmberHandover('/dashboard/projects')).toBe('/dashboard/projects');
  });

  it('leaves a path this app has taken over alone', async () => {
    vi.doMock('./match.ts', () => ({ findEmberPath: () => undefined }));

    const { startEmberHandover, enableEmberHandover } = await loadHandover();

    enableEmberHandover();

    expect(startEmberHandover('/startup-sequence/test')).toBeUndefined();

    vi.doUnmock('./match.ts');
  });

  /* The Ember app is the default, so a path nobody listed still reaches it. */
  it('claims a path neither app was asked about', async () => {
    const { startEmberHandover, enableEmberHandover } = await loadHandover();

    enableEmberHandover();

    expect(startEmberHandover('/nothing/here')).toBe('/nothing/here');
  });
});
