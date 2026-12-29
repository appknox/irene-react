import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import RiskOverridden from '@irene/ui/svgs/risk-overridden.svg?react';

import { getRiskLabel, getRiskName, RISK_TAG_CLASS } from '@/components/analysis-risk/risk';

import { AnalysisRiskText } from './risk-text';

interface AnalysisRiskTagProps {
  risk: number | null | undefined;
  isOverridden?: boolean;
  originalRisk?: number | null;
  overriddenRisk?: number | null;
  disableTooltip?: boolean;
  className?: string;
}

/**
 * The filled tag one finding's severity is shown in.
 *
 * An overridden severity carries a marker, and the marker explains itself when
 * the original severity is known. A vulnerability preference holds no original
 * to compare against, so it asks for the tooltip to be left off.
 *
 * @param props.risk - The severity the tag names.
 * @param props.isOverridden - Whether the severity was set by hand rather than by the scan.
 * @param props.originalRisk - What the scan reported, absent where nothing is held.
 * @param props.overriddenRisk - What the severity was set to.
 * @param props.disableTooltip - Whether the marker explains itself.
 * @param props.className - Classes for the tag.
 */
export function AnalysisRiskTag({
  risk,
  isOverridden = false,
  originalRisk,
  overriddenRisk,
  disableTooltip = false,
  className,
}: Readonly<AnalysisRiskTagProps>) {
  return (
    <span
      className={cn(
        'inline-flex w-28.75 items-center justify-center gap-1 rounded-xs py-1.25 align-middle',
        RISK_TAG_CLASS[getRiskName(risk)],
        className
      )}
      data-test-analysis-risk-tag={getRiskLabel(risk)}
    >
      {isOverridden && (
        <AkTooltip
          arrow
          disabled={disableTooltip}
          title={
            <span className="flex items-center justify-center gap-1">
              <AkTypography tag="span" color="inherit">
                {akMT('overridden')}:
              </AkTypography>

              <AnalysisRiskText risk={originalRisk} />

              <AkIcon name="material-symbols:east" className="size-4.5" aria-hidden="true" />

              <AnalysisRiskText risk={overriddenRisk} />
            </span>
          }
        >
          <RiskOverridden aria-hidden="true" className="size-5 shrink-0" />
        </AkTooltip>
      )}

      <AkTypography tag="span" color="inherit">
        {getRiskLabel(risk)}
      </AkTypography>
    </span>
  );
}
