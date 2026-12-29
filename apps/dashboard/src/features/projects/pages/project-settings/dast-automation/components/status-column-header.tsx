import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

/** The status column's heading, with what the toggle in it does. */
export function StatusColumnHeader() {
  return (
    <div className="flex items-center justify-end gap-1.75">
      <AkTypography fontWeight="medium">{akMT('status')}</AkTypography>

      <AkTooltip arrow color="dark" title={akMT('dastAutomation.statusColumnToggleInfo')}>
        <AkIcon
          name="material-symbols:info"
          className="size-4"
          data-test-dast-automation-status-header-info
        />
      </AkTooltip>
    </div>
  );
}
