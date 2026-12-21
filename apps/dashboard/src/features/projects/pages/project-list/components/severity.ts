import type { ApiFileRisk } from '@irene/api/services/file';
import { akMT } from '@irene/translations/intl';

/** One severity and how many findings a file has at it. */
export interface SeverityCount {
  key: string;
  label: string;
  value: number;
  dotClass: string;
  hasOverriddenPassedRisks?: boolean;
}

/**
 * The findings of one file, by severity, in the order every chart and row shows them.
 *
 * @param risk - The counts, absent while they load, which reads as zero at every severity.
 * @param showsUnknownAnalysis - Whether the project counts findings that were not tested, which adds the untested row.
 * @returns One entry per severity shown.
 */
export function severityCounts(
  risk: ApiFileRisk | undefined,
  showsUnknownAnalysis: boolean
): SeverityCount[] {
  const overriddenPassed = risk?.overridden_passed_risk_count ?? 0;

  const counts: SeverityCount[] = [
    {
      key: 'critical',
      label: akMT('critical'),
      value: risk?.risk_count_critical ?? 0,
      dotClass: 'bg-severity-critical',
    },
    {
      key: 'high',
      label: akMT('high'),
      value: risk?.risk_count_high ?? 0,
      dotClass: 'bg-severity-high',
    },
    {
      key: 'medium',
      label: akMT('medium'),
      value: risk?.risk_count_medium ?? 0,
      dotClass: 'bg-severity-medium',
    },
    {
      key: 'low',
      label: akMT('low'),
      value: risk?.risk_count_low ?? 0,
      dotClass: 'bg-severity-low',
    },
    {
      key: 'passed',
      label: akMT('passed'),
      value: risk?.risk_count_passed ?? 0,
      dotClass: 'bg-severity-passed',
      hasOverriddenPassedRisks: overriddenPassed > 0,
    },
  ];

  if (showsUnknownAnalysis) {
    counts.push({
      key: 'untested',
      label: akMT('untested'),
      value: risk?.risk_count_unknown ?? 0,
      dotClass: 'bg-severity-untested',
    });
  }

  return counts;
}

/** How many findings the file has across every severity shown. */
export const totalRiskCount = (counts: SeverityCount[]) =>
  counts.reduce((total, count) => total + count.value, 0);
