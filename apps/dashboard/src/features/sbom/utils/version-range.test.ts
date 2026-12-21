import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import type { SbomVersionRange } from '@irene/api/services/sbom';

import { humanizedVersionRange, parseVersions } from './version-range';

describe('humanizedVersionRange', () => {
  it('reads a range with only an upper bound as "<= x"', () => {
    const bound = faker.system.semver();

    expect(humanizedVersionRange({ version: null, less_than_equal: bound })).toEqual({
      affectedRange: `<= ${bound}`,
      fixedRange: null,
    });
  });

  it('reads a range from a version to an exclusive bound as ">= a, < b" with b as the fixed version', () => {
    const from = faker.system.semver();
    const to = faker.system.semver();

    expect(humanizedVersionRange({ version: from, less_than: to })).toEqual({
      affectedRange: `>= ${from}, < ${to}`,
      fixedRange: to,
    });
  });

  it('reads the stored less_than_equal key as an affected bound with no fix', () => {
    expect(humanizedVersionRange({ version: null, less_than_equal: '1.33' })).toEqual({
      affectedRange: '<= 1.33',
      fixedRange: null,
    });
  });

  it('falls back to the patched version when the range has no less_than bound', () => {
    expect(
      humanizedVersionRange({ version: null, less_than_equal: '1.33', patched: '2.0' })
    ).toEqual({ affectedRange: '<= 1.33', fixedRange: '2.0' });

    expect(humanizedVersionRange({ version: null, less_than: '1.31', patched: '2.0' })).toEqual({
      affectedRange: '< 1.31',
      fixedRange: '1.31',
    });
  });

  it('still reads the less_than_or_equal key', () => {
    expect(humanizedVersionRange({ version: '1.0', less_than_or_equal: '1.33' })).toEqual({
      affectedRange: '>= 1.0, <= 1.33',
      fixedRange: null,
    });
  });

  it('derives the fix from less_than', () => {
    expect(humanizedVersionRange({ version: null, less_than: '1.31' })).toEqual({
      affectedRange: '< 1.31',
      fixedRange: '1.31',
    });
  });

  it('reads a lone version as the affected range', () => {
    const version = faker.system.semver();

    expect(humanizedVersionRange({ version })).toEqual({
      affectedRange: version,
      fixedRange: null,
    });
  });

  it('treats "0" and blank as empty', () => {
    const range: SbomVersionRange = {
      version: ' ',
      less_than: '0',
      less_than_or_equal: '',
      patched: ' 0 ',
    };

    expect(humanizedVersionRange(range)).toBeNull();
  });

  it('returns null when nothing is affected or fixed', () => {
    expect(humanizedVersionRange({ version: null })).toBeNull();
  });
});

describe('parseVersions', () => {
  it('words each range and leaves an entry whose range would not parse without one', () => {
    const version = faker.system.semver();
    const bound = faker.system.semver();

    expect(
      parseVersions([
        { version: null, versionRange: { version, less_than: bound } },
        { version: null, versionRange: null },
      ])
    ).toEqual([
      { version: null, range: { affectedRange: `>= ${version}, < ${bound}`, fixedRange: bound } },
      { version: null, range: null },
    ]);
  });
});
