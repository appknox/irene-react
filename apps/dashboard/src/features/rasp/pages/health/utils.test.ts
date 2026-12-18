import { describe, expect, it } from 'vitest';
import { formatRaspShare } from './utils';

describe('formatRaspShare', () => {
  it('states a part as a percentage to one decimal', () => {
    expect(formatRaspShare(1, 3, 'unknown')).toBe('33.3%');
  });

  it('leaves the share unknown when the whole is none', () => {
    expect(formatRaspShare(0, 0, 'unknown')).toBe('unknown');
  });
});
