import { describe, expect, it } from 'vitest';

import { buildSbomProject } from '@tests/factories';

import { isSbomProjectVulnerable } from './project';

describe('isSbomProjectVulnerable', () => {
  it('reads an app whose latest scan found a vulnerability as vulnerable', () => {
    expect(isSbomProjectVulnerable(buildSbomProject({ status: 'VULNERABLE' }))).toBe(true);
    expect(isSbomProjectVulnerable(buildSbomProject({ status: 'SECURE' }))).toBe(false);
    expect(isSbomProjectVulnerable(buildSbomProject({ status: null }))).toBe(false);
  });
});
