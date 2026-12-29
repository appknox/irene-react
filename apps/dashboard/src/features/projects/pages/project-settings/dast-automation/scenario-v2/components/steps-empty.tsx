import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import NoParameterData from '@irene/ui/svgs/no-parameter-data.svg?react';

import { AddStepsPopover } from './add-steps-popover';
import type { StepActionConfig } from '../utils/step-actions';

interface StepsEmptyProps {
  onAdd: (config: StepActionConfig) => void;
}

/**
 * What a scenario with no steps shows in place of the table.
 *
 * @param props.onAdd - Called with the action the reader picked for the first step.
 */
export function StepsEmpty({ onAdd }: Readonly<StepsEmptyProps>) {
  return (
    <div
      className="flex w-full items-center justify-center gap-10.5 bg-background py-18 shadow-12"
      data-test-scenario-v2-empty
    >
      <NoParameterData aria-hidden="true" />

      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.75">
          <AkTypography tag="h4" variant="h6" fontWeight="bold">
            {akMT('noDataAvailable')}
          </AkTypography>

          <AkTypography className="max-w-89">
            {akMT('dastAutomation.noStepsAvailable')}
          </AkTypography>
        </div>

        <div className="flex">
          <AddStepsPopover onAdd={onAdd} />
        </div>
      </div>
    </div>
  );
}
