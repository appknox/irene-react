import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRiskThreshold } from '@irene/api/services/integration';

import { getRiskLabel } from '@/components/analysis-risk/risk';
import { THRESHOLDS } from '@/features/projects/pages/project-settings/integrations/utils/threshold';

interface ThresholdSelectProps {
  value: ApiRiskThreshold;
  onChange: (threshold: ApiRiskThreshold) => void;
  className?: string;
}

/**
 * The severity an integration reports at, labelled and chosen.
 *
 * @param props.value - The chosen severity.
 * @param props.onChange - Called with the severity chosen.
 * @param props.className - Classes for the trigger, which each integration sizes for itself.
 */
export function ThresholdSelect({ value, onChange, className }: Readonly<ThresholdSelectProps>) {
  return (
    <div className="flex flex-col gap-1.75">
      <AkTypography tag="h6" variant="h6">
        {akMT('threshold')}
      </AkTypography>

      <AkSelect
        value={String(value)}
        onValueChange={(next) => onChange(Number(next) as ApiRiskThreshold)}
      >
        <AkSelectTrigger className={className} data-test-integration-threshold-select>
          <AkSelectValue placeholder={akMT('selectThreshold')} />
        </AkSelectTrigger>

        <AkSelectContent>
          {THRESHOLDS.map((threshold) => (
            <AkSelectItem key={threshold} value={String(threshold)}>
              {getRiskLabel(threshold)}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}
