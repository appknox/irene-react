import { AnalysisRiskTag } from '@/components/analysis-risk/risk-tag';

interface ThresholdTagProps {
  threshold: number;
}

/**
 * The severity an integration reports at, drawn as the severity tag.
 *
 * A threshold takes the same values as a severity, so it reads as the severity
 * a finding has to reach before this integration carries it.
 *
 * @param props.threshold - The severity to draw.
 */
export function ThresholdTag({ threshold }: Readonly<ThresholdTagProps>) {
  return (
    <AnalysisRiskTag risk={threshold} disableTooltip className="w-fit min-w-16.25 px-1.5 py-1" />
  );
}
