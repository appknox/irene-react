import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import NoParameterData from '@irene/ui/svgs/no-parameter-data.svg?react';

/** What a scenario with no parameters shows in place of the list. */
export function ParametersEmpty() {
  return (
    <div
      className="flex w-full items-center justify-center gap-10.5 bg-background px-13 py-20"
      data-test-scenario-parameters-empty
    >
      <NoParameterData aria-hidden="true" />

      <div className="flex flex-col gap-1.75">
        <AkTypography tag="h4" variant="h6">
          {akMT('noDataAvailable')}
        </AkTypography>

        <AkTypography className="max-w-89">
          {akMT('dastAutomation.noParamaterAvailable')}
        </AkTypography>
      </div>
    </div>
  );
}
