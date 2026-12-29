import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

/** Names the two parameter columns, and says what an input type is. */
export function ParameterColumns() {
  return (
    <div
      className="
        grid min-w-200 grid-cols-[260px_260px_80px] content-center gap-x-7.5 px-5.25 py-2.75
      "
      data-test-scenario-parameter-columns
    >
      <div className="flex items-center gap-1">
        <label htmlFor="parameter-type">
          <AkTypography tag="span" fontWeight="medium">
            {akMT('dastAutomation.inputType')}
          </AkTypography>
        </label>

        <AkTooltip
          arrow
          side="bottom"
          align="end"
          title={
            <div className="w-66 p-1.75">
              <AkTypography variant="body2" color="inherit" className="min-w-55 whitespace-normal">
                {akMT('dastAutomation.inputTypeColumnHeaderInfo')}
              </AkTypography>
            </div>
          }
        >
          <AkIcon
            name="material-symbols:help"
            color="textSecondary"
            size="16px"
            data-test-scenario-parameter-columns-info
          />
        </AkTooltip>
      </div>

      <label htmlFor="parameter-value">
        <AkTypography tag="span" fontWeight="medium">
          {akMT('dastAutomation.inputValue')}
        </AkTypography>
      </label>
    </div>
  );
}
