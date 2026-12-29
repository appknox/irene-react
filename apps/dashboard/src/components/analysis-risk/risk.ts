import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';

/** The words a severity is named by, which are also the translation ids irene uses. */
export type RiskName = 'untested' | 'passed' | 'low' | 'medium' | 'high' | 'critical';

const RISK_NAMES: Record<number, RiskName> = {
  [ENUMS.RISK.UNKNOWN]: 'untested',
  [ENUMS.RISK.NONE]: 'passed',
  [ENUMS.RISK.LOW]: 'low',
  [ENUMS.RISK.MEDIUM]: 'medium',
  [ENUMS.RISK.HIGH]: 'high',
  [ENUMS.RISK.CRITICAL]: 'critical',
};

/** The text colour one severity's name is written in. */
export const RISK_TEXT_CLASS: Record<RiskName, string> = {
  critical: cn('text-severity-critical'),
  high: cn('text-severity-high'),
  medium: cn('text-severity-medium'),
  low: cn('text-severity-low'),
  passed: cn('text-severity-passed'),
  untested: cn('text-severity-untested'),
};

/** The background one severity's tag is filled with. */
export const RISK_TAG_CLASS: Record<RiskName, string> = {
  critical: cn('bg-severity-critical text-white'),
  high: cn('bg-severity-high text-white'),
  medium: cn('bg-severity-medium text-white'),
  low: cn('bg-severity-low text-white'),
  passed: cn('bg-severity-passed text-white'),
  untested: cn('bg-severity-untested text-white'),
};

/** The severities an override may be set to, highest first, with untested left out. */
export const OVERRIDABLE_RISKS: number[] = [
  ENUMS.RISK.CRITICAL,
  ENUMS.RISK.HIGH,
  ENUMS.RISK.MEDIUM,
  ENUMS.RISK.LOW,
  ENUMS.RISK.NONE,
];

/**
 * Names one severity.
 *
 * @param risk - The severity, absent where a finding has none.
 * @returns The severity's name, `untested` where none is held.
 */
export const getRiskName = (risk: number | null | undefined): RiskName => {
  if (risk === null || risk === undefined) {
    return 'untested';
  }

  return RISK_NAMES[risk] ?? 'untested';
};

/**
 * Reads one severity's name in the account's own language.
 *
 * @param risk - The severity, absent where a finding has none.
 * @returns The severity's name, translated.
 */
export const getRiskLabel = (risk: number | null | undefined) => {
  switch (getRiskName(risk)) {
    case 'critical':
      return akMT('critical');

    case 'high':
      return akMT('high');

    case 'medium':
      return akMT('medium');

    case 'low':
      return akMT('low');

    case 'passed':
      return akMT('passed');

    default:
      return akMT('untested');
  }
};
