import { describe, expect, it } from 'vitest';
import { reachabilityTone, SBOM_FINDING_EXPOSURE, verdictForExposure } from './reachability';

describe('reachabilityTone', () => {
  it.each([
    ['REACHABLE', 'reachable'],
    ['CONFIRMED_REACHABLE', 'reachable'],
    ['CONDITION_MET', 'reachable'],
    ['POTENTIALLY_REACHABLE', 'potential'],
    ['CONDITION_POSSIBLY_MET', 'potential'],
    ['NO_PATH_FOUND', 'no-path'],
    ['CONDITION_NOT_MET', 'no-path'],
    ['UNSUPPORTED', 'unsupported'],
    ['UNKNOWN', 'inconclusive'],
    ['A_NEW_VERDICT', 'inconclusive'],
    [null, 'inconclusive'],
  ])('reads %s as %s', (verdict, tone) => {
    expect(reachabilityTone(verdict)).toBe(tone);
  });
});

describe('verdictForExposure', () => {
  it.each([
    [SBOM_FINDING_EXPOSURE.CONFIRMED, 'CONFIRMED_REACHABLE'],
    [SBOM_FINDING_EXPOSURE.POTENTIAL, 'POTENTIALLY_REACHABLE'],
    [SBOM_FINDING_EXPOSURE.NONE_OBSERVED, 'NO_PATH_FOUND'],
    [SBOM_FINDING_EXPOSURE.UNSUPPORTED, 'UNSUPPORTED'],
    [SBOM_FINDING_EXPOSURE.UNKNOWN, 'UNKNOWN'],
    ['SOMETHING_NEW', 'UNKNOWN'],
    [undefined, null],
  ])('reads %s as %s', (exposure, verdict) => {
    expect(verdictForExposure(exposure)).toBe(verdict);
  });
});
