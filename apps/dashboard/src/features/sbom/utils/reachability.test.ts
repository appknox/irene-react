import { describe, expect, it } from 'vitest';

import {
  findingDisplayVerdict,
  isConfirmedFinding,
  isQuietReachabilityVerdict,
  isReachableOrPotentialFinding,
  reachabilityTone,
  SBOM_FINDING_EXPOSURE,
  verdictForExposure,
} from './reachability';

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

describe('isQuietReachabilityVerdict', () => {
  it.each([
    ['UNKNOWN', true],
    ['UNSUPPORTED', true],
    [null, true],
    ['', true],
    ['NO_PATH_FOUND', false],
    ['A_NEW_VERDICT', false],
  ])('answers for %s', (verdict, quiet) => {
    expect(isQuietReachabilityVerdict(verdict)).toBe(quiet);
  });
});

describe('the verdict a finding is judged by', () => {
  const { CONFIRMED, POTENTIAL, NONE_OBSERVED } = SBOM_FINDING_EXPOSURE;

  it.each([
    [{ exposure: CONFIRMED }, true, true],
    [{ exposure: POTENTIAL }, false, true],
    [{ exposure: POTENTIAL, verdict: 'REACHABLE' }, false, true],
    [{ exposure: NONE_OBSERVED, verdict: 'REACHABLE' }, false, false],
    [{ verdict: 'CONFIRMED_REACHABLE' }, true, true],
    [{ verdict: 'REACHABLE' }, true, true],
    [{ verdict: 'POTENTIALLY_REACHABLE' }, false, true],
    [{ verdict: 'NO_PATH_FOUND' }, false, false],
    [{ verdict: 'UNKNOWN' }, false, false],
    [null, false, false],
  ])('is the exposure before the verdict for %j', (finding, confirmed, reachableOrPotential) => {
    expect(isConfirmedFinding(finding)).toBe(confirmed);
    expect(isReachableOrPotentialFinding(finding)).toBe(reachableOrPotential);
  });

  it('is none without a finding', () => {
    expect(findingDisplayVerdict(null)).toBeNull();
  });
});
