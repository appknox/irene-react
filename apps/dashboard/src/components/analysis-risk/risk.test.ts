import { describe, expect, it } from 'vitest';

import {
  getRiskLabel,
  getRiskName,
  OVERRIDABLE_RISKS,
  RISK_TAG_CLASS,
  RISK_TEXT_CLASS,
} from '@/components/analysis-risk/risk';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

const SEVERITIES = [
  { risk: ENUMS.RISK.CRITICAL, name: 'critical', label: akMT('critical') },
  { risk: ENUMS.RISK.HIGH, name: 'high', label: akMT('high') },
  { risk: ENUMS.RISK.MEDIUM, name: 'medium', label: akMT('medium') },
  { risk: ENUMS.RISK.LOW, name: 'low', label: akMT('low') },
  { risk: ENUMS.RISK.NONE, name: 'passed', label: akMT('passed') },
  { risk: ENUMS.RISK.UNKNOWN, name: 'untested', label: akMT('untested') },
] as const;

describe('naming one severity', () => {
  it.each(SEVERITIES)('names the severity the server reports as $risk', ({ risk, name }) => {
    expect(getRiskName(risk)).toBe(name);
  });

  it.each([null, undefined])('reads a finding with %s severity as untested', (risk) => {
    expect(getRiskName(risk)).toBe('untested');
    expect(getRiskLabel(risk)).toBe(akMT('untested'));
  });

  it.each(SEVERITIES)('translates the severity reported as $risk', ({ risk, label }) => {
    expect(getRiskLabel(risk)).toBe(label);
  });

  it.each(OVERRIDABLE_RISKS)('draws the severity reported as %i', (risk) => {
    expect(RISK_TEXT_CLASS[getRiskName(risk)]).toBeTruthy();
    expect(RISK_TAG_CLASS[getRiskName(risk)]).toBeTruthy();
  });
});
