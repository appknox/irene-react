import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { buildRaspEvalCase, buildRaspEvalEvidence } from '@tests/factories/rasp-settings';

import {
  evalEffectText,
  evalEvidenceText,
  evalLegLabel,
  evalPreventionStatus,
  evalRunsFilter,
  evalTimeline,
  evalVerdictStatus,
  NO_EVAL_FILTERS,
} from './utils';

describe('evalRunsFilter', () => {
  it('leaves out every blank field and every "all"', () => {
    expect(evalRunsFilter(NO_EVAL_FILTERS)).toEqual({});
  });

  it('carries the fields set, the scenario trimmed', () => {
    expect(
      evalRunsFilter({
        sourceKind: 'attacker',
        scenarioId: ' AT-I02 ',
        environmentCode: 'S',
        from: '2026-12-01',
        to: '2026-12-18',
      })
    ).toEqual({
      sourceKind: 'attacker',
      scenarioId: 'AT-I02',
      environmentCode: 'S',
      from: '2026-12-01',
      to: '2026-12-18',
    });
  });
});

describe('evalVerdictStatus', () => {
  it.each([
    ['bypassed', 'blocked'],
    ['BLOCKED', 'warned'],
    ['detected', 'ok'],
    ['PASS', 'ok'],
    ['whatever', 'warned'],
  ])('reads %s as %s', (verdict, status) => {
    expect(evalVerdictStatus(verdict)).toBe(status);
  });
});

describe('evalPreventionStatus', () => {
  it('never reads a prevention as green', () => {
    expect(evalPreventionStatus('not-prevented')).toBe('blocked');
    expect(evalPreventionStatus('unproven')).toBe('warned');
  });
});

describe('evalEffectText', () => {
  it('says an effect without a probe is not measured, never zero', () => {
    expect(evalEffectText({ effectProbeKind: null, businessEffectCount: 0 })).toBe(
      akMT('rasp.settings.evals.notMeasured')
    );
  });

  it('names the probe beside a measured count, or that none was recorded', () => {
    expect(evalEffectText({ effectProbeKind: 'ledger', businessEffectCount: 3 })).toBe(
      akMT('rasp.settings.evals.effectMeasured', { count: '3', probe: 'ledger' })
    );

    expect(evalEffectText({ effectProbeKind: 'ledger', businessEffectCount: null })).toBe(
      akMT('rasp.settings.evals.effectMeasured', {
        count: akMT('rasp.settings.evals.noCount'),
        probe: 'ledger',
      })
    );
  });
});

describe('evalLegLabel', () => {
  it.each([
    ['baseline', 'rasp.settings.evals.leg.baseline'],
    ['attack', 'rasp.settings.evals.leg.attack'],
    ['acceptance', 'rasp.settings.evals.leg.acceptance'],
    ['manual', 'rasp.settings.evals.leg.manual'],
  ] as const)('names the %s leg', (leg, key) => {
    expect(evalLegLabel(leg)).toBe(akMT(key));
  });
});

describe('evalTimeline', () => {
  it('puts the clean controls first, the rest in the order given', () => {
    const attack = buildRaspEvalCase({ leg: 'attack' });
    const baseline = buildRaspEvalCase({ leg: 'baseline' });
    const second = buildRaspEvalCase({ leg: 'attack' });

    expect(evalTimeline([attack, baseline, second])).toEqual([baseline, attack, second]);
  });
});

describe('evalEvidenceText', () => {
  it('says when the evidence can be downloaded', () => {
    expect(evalEvidenceText(buildRaspEvalEvidence({ downloadable: true }))).toBe(
      akMT('rasp.settings.evals.evidence.downloadable')
    );
  });

  it('names every bar raw, declared evidence fails', () => {
    expect(evalEvidenceText(buildRaspEvalEvidence())).toBe(
      akMT('rasp.settings.evals.evidence.unavailable', {
        bars: `${akMT('rasp.settings.evals.evidence.notRedacted')}, ${akMT('rasp.settings.evals.evidence.declared')}`,
      })
    );
  });

  it('names a missing digest, and falls back to unverified content', () => {
    expect(
      evalEvidenceText(
        buildRaspEvalEvidence({ redactionState: 'redacted', verification: 'missing' })
      )
    ).toBe(
      akMT('rasp.settings.evals.evidence.unavailable', {
        bars: akMT('rasp.settings.evals.evidence.noDigest'),
      })
    );

    expect(
      evalEvidenceText(
        buildRaspEvalEvidence({ redactionState: 'redacted', verification: 'hash-verified' })
      )
    ).toBe(
      akMT('rasp.settings.evals.evidence.unavailable', {
        bars: akMT('rasp.settings.evals.evidence.notVerified'),
      })
    );
  });
});
