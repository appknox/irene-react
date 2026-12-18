import { describe, expect, it } from 'vitest';
import { isRaspBuildBehind, raspBuildStatus, raspStageStatus } from './builds';

describe('raspBuildStatus', () => {
  it.each([
    ['ok', 'ok'],
    ['succeeded', 'ok'],
    ['failed', 'blocked'],
    ['queued', 'off'],
    ['running', 'monitoring'],
    ['warn', 'warned'],
    ['something-new', 'warned'],
  ])('draws a %s build as %s', (status, drawn) => {
    expect(raspBuildStatus(status)).toBe(drawn);
  });
});

describe('raspStageStatus', () => {
  it.each([
    ['ok', 'ok'],
    ['done', 'ok'],
    ['failed', 'blocked'],
    ['pending', 'off'],
  ])('draws a %s stage as %s', (state, drawn) => {
    expect(raspStageStatus(state)).toBe(drawn);
  });
});

describe('isRaspBuildBehind', () => {
  it('marks a build pinned to an older revision than the profile has now', () => {
    expect(isRaspBuildBehind(3, 4)).toBe(true);
  });

  it('leaves a build on the current revision alone', () => {
    expect(isRaspBuildBehind(4, 4)).toBe(false);
  });

  it('never marks a build pinned to no profile', () => {
    expect(isRaspBuildBehind(0, 4)).toBe(false);
  });

  it('cannot say while the profile is not known', () => {
    expect(isRaspBuildBehind(3, undefined)).toBe(false);
  });
});
