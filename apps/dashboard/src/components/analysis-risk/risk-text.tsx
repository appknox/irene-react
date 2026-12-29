import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { getRiskLabel, getRiskName, RISK_TEXT_CLASS } from '@/components/analysis-risk/risk';

interface AnalysisRiskTextProps {
  risk: number | null | undefined;
  fontWeight?: 'regular' | 'medium' | 'bold';
}

/**
 * One severity's name, in the colour that severity is drawn in everywhere.
 *
 * @param props.risk - The severity, absent where a finding has none, which reads as untested.
 * @param props.fontWeight - How heavily the name is set.
 */
export function AnalysisRiskText({
  risk,
  fontWeight = 'bold',
  ...props
}: Readonly<AnalysisRiskTextProps>) {
  return (
    <AkTypography
      tag="span"
      fontWeight={fontWeight}
      className={cn(RISK_TEXT_CLASS[getRiskName(risk)])}
      {...props}
    >
      {getRiskLabel(risk)}
    </AkTypography>
  );
}
