import { describe, expect, it } from 'vitest';

import {
  severityCounts,
  totalRiskCount,
} from '@/features/projects/pages/project-list/components/severity';

import { buildFileRisk } from '@tests/factories';

const keysOf = (showsUnknownAnalysis: boolean) =>
  severityCounts(undefined, showsUnknownAnalysis).map((count) => count.key);

describe('severityCounts', () => {
  it('reads the five severities every file is counted at, worst first', () => {
    expect(keysOf(false)).toEqual(['critical', 'high', 'medium', 'low', 'passed']);
  });

  it('counts the untested only where the project asks for unknown analysis', () => {
    expect(keysOf(true)).toContain('untested');
    expect(keysOf(false)).not.toContain('untested');
  });

  it('reads every count from the file', () => {
    const risk = buildFileRisk({
      risk_count_critical: 1,
      risk_count_high: 2,
      risk_count_medium: 3,
      risk_count_low: 4,
      risk_count_passed: 5,
      risk_count_unknown: 6,
    });

    const byKey = Object.fromEntries(
      severityCounts(risk, true).map((count) => [count.key, count.value])
    );

    expect(byKey).toEqual({
      critical: risk.risk_count_critical,
      high: risk.risk_count_high,
      medium: risk.risk_count_medium,
      low: risk.risk_count_low,
      passed: risk.risk_count_passed,
      untested: risk.risk_count_unknown,
    });
  });

  it('reads as zero everywhere while the counts are still coming', () => {
    expect(totalRiskCount(severityCounts(undefined, true))).toBe(0);
  });

  it('marks the passed count when findings were passed by hand', () => {
    const passed = severityCounts(buildFileRisk({ overridden_passed_risk_count: 2 }), false).find(
      (count) => count.key === 'passed'
    );

    expect(passed?.hasOverriddenPassedRisks).toBe(true);
  });

  it('leaves the passed count unmarked when none were', () => {
    const passed = severityCounts(buildFileRisk(), false).find((count) => count.key === 'passed');

    expect(passed?.hasOverriddenPassedRisks).toBe(false);
  });

  it('names every severity for the reader', () => {
    expect(severityCounts(buildFileRisk(), true).every((count) => count.label.trim() !== '')).toBe(
      true
    );
  });
});

describe('totalRiskCount', () => {
  it('adds up every severity shown', () => {
    const risk = buildFileRisk({ risk_count_critical: 2, risk_count_low: 3 });

    expect(totalRiskCount(severityCounts(risk, false))).toBe(5);
  });

  it('counts the untested only when it is shown', () => {
    const risk = buildFileRisk({ risk_count_unknown: 4 });

    expect(totalRiskCount(severityCounts(risk, false))).toBe(0);
    expect(totalRiskCount(severityCounts(risk, true))).toBe(4);
  });
});
