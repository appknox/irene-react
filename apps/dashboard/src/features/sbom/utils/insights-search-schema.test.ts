import { describe, expect, it } from 'vitest';
import { sbomInsightsSearchSchema } from './insights-search-schema';

describe('sbomInsightsSearchSchema', () => {
  it.each([
    ['an id', 'CVE-2024-1234', 'CVE-2024-1234'],
    ['an id of digits as text', 1234, '1234'],
    ['the first of several', ['CVE-2024-1', 'CVE-2024-2'], 'CVE-2024-1'],
    ['the first of several as text', [1234, 'CVE-2024-2'], '1234'],
    ['none for an empty id', '', undefined],
    ['none when the first of several is empty', ['', 'CVE-2024-2'], undefined],
    ['none for an empty list', [], undefined],
    ['none for an object', { id: 'CVE-2024-1' }, undefined],
    ['none when absent', undefined, undefined],
  ])('reads %s', (_, vuln, id) => {
    expect(sbomInsightsSearchSchema.parse({ vuln }).vuln).toBe(id);
  });
});
