import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import {
  formatRaspCompactCount,
  formatRaspCount,
  formatRaspMetric,
  shortenRaspDigest,
} from './format';

describe('formatRaspCount', () => {
  it('groups the thousands of a count', () => {
    expect(formatRaspCount(1284)).toBe('1,284');
  });
});

describe('formatRaspCompactCount', () => {
  it('keeps every digit below a million and shortens from there', () => {
    expect(formatRaspCompactCount(0)).toBe('0');
    expect(formatRaspCompactCount(999_999)).toBe('999,999');
    expect(formatRaspCompactCount(14_000_000)).toBe('14M');
    expect(formatRaspCompactCount(1_250_000)).toBe('1.3M');
  });
});

describe('formatRaspMetric', () => {
  it('says unknown for a metric no contract measures, never zero', () => {
    expect(formatRaspMetric(null, 'unknown')).toBe('unknown');
    expect(formatRaspMetric(undefined, 'unknown')).toBe('unknown');
  });

  it('shows a measured zero as zero', () => {
    expect(formatRaspMetric(0, 'unknown')).toBe('0');
  });
});

describe('shortenRaspDigest', () => {
  it('keeps the head of a long digest and marks the cut', () => {
    const digest = faker.string.hexadecimal({ length: 64, prefix: '' });

    expect(shortenRaspDigest(digest)).toBe(`${digest.slice(0, 16)}…`);
  });

  it('leaves a short value whole', () => {
    expect(shortenRaspDigest('abc123')).toBe('abc123');
  });
});
