import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { formatRaspCount, formatRaspMetric, shortenRaspDigest } from './format';

describe('formatRaspCount', () => {
  it('groups the thousands of a count', () => {
    expect(formatRaspCount(1284)).toBe('1,284');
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
