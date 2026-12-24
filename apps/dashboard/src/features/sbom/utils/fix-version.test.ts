import { describe, expect, it } from 'vitest';

import {
  applicableFixVersion,
  compareVersions,
  highestVersion,
  matchFlavour,
  patchLine,
  upgradeCoverage,
} from './fix-version';

/** Joined, so a four-part version is not read as an IP address. */
const v = (...parts: number[]) => parts.join('.');

describe('compareVersions', () => {
  it.each([
    ['2.12.10', '2.12.9', 1],
    [v(2, 12, 7, 1), '2.12.7', 1],
    ['2.12.7', v(2, 12, 7, 0), 0],
    ['1.0.0-rc1', '1.0.0', -1],
    ['1.0.0-alpha', '1.0.0-beta', -1],
    [null, '1.0', -1],
    [undefined, null, 0],
  ])('orders %s against %s as %i', (left, right, order) => {
    expect(compareVersions(left, right)).toBe(order);
  });
});

describe('highestVersion', () => {
  it('passes over the vulnerabilities without a fix', () => {
    expect(highestVersion([v(2, 12, 6, 1), null, v(2, 12, 7, 1), v(2, 9, 10, 8)])).toBe(
      v(2, 12, 7, 1)
    );
  });

  it('is none when nothing has a fix', () => {
    expect(highestVersion([null, null])).toBeNull();
  });
});

describe('applicableFixVersion', () => {
  const fixes = [v(2, 9, 10, 8), '2.11.4', v(2, 10, 5, 1)];

  it.each([
    ['the lowest fix above the current version', fixes, '2.10.0', v(2, 10, 5, 1)],
    ['the highest fix without a current version', fixes, null, '2.11.4'],
    ['none when every fix is a downgrade', fixes, '3.0.0', null],
    ['none when the current version is the highest fix', fixes, '2.11.4', null],
    ['none without fixes', [], '1.0', null],
  ])('picks %s', (_, listed, current, fix) => {
    expect(applicableFixVersion(listed, current)).toBe(fix);
  });
});

describe('matchFlavour', () => {
  it.each([
    ['32.0.0-android', '31.1-jre', '32.0.0-jre'],
    ['32.0.0-jre', '31.1-android', '32.0.0-android'],
    ['32.0.0-jre', '31.1-jre', '32.0.0-jre'],
    ['2.0', '1.33', '2.0'],
    ['2.0.0-RC1', '1.33-jre', '2.0.0-RC1'],
    [null, '31.1-jre', null],
    ['32.0.0-android', null, '32.0.0-android'],
  ])('offers %s to a component at %s as %s', (fix, current, offered) => {
    expect(matchFlavour(fix, current)).toBe(offered);
  });
});

describe('patchLine', () => {
  it.each([
    ['2.12.0', '2.12.2', '2.12'],
    ['2.12.0', '2.13.0', null],
    ['2.9.8', '2.12.7', null],
    ['1.12.0', '2.12.0', null],
    ['1', '2', null],
    [null, '2.12.2', null],
  ])('names the line %s and %s share as %s', (current, fix, line) => {
    expect(patchLine(current, fix)).toBe(line);
  });
});

describe('upgradeCoverage', () => {
  it('counts the vulnerabilities with a fix against all of them', () => {
    expect(upgradeCoverage([v(2, 12, 6, 1), v(2, 12, 7, 1), null])).toEqual({
      version: v(2, 12, 7, 1),
      fixedCount: 2,
      total: 3,
    });
  });
});
