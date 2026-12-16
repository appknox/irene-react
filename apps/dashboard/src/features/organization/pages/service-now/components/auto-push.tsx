import { akMT } from '@irene/translations/intl';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';

interface AutoPushProps {
  checked: boolean;
  isDisabled?: boolean;
  onChange?: (checked: boolean) => void;
}

/**
 * Whether findings are pushed to ServiceNow as soon as a scan finishes.
 *
 * The same block stands in the first step and on the connected screen, where
 * irene shows it set but not changeable: changing it means connecting again.
 *
 * @param props.checked - Whether pushing is on.
 * @param props.isDisabled - Shows the setting without offering it.
 * @param props.onChange - Called with the new setting.
 */
export function AutoPush({ checked, isDisabled = false, onChange }: Readonly<AutoPushProps>) {
  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex w-full items-center justify-between">
        <AkTypography className="font-medium">{akMT('serviceNow.autoPush')}</AkTypography>

        <AkToggle
          size="small"
          checked={checked}
          disabled={isDisabled}
          onCheckedChange={onChange}
          data-test-service-now-auto-push
        />
      </div>

      <AkTypography variant="body2" color="textSecondary">
        {akMT('serviceNow.autoPushDesc')}
      </AkTypography>
    </div>
  );
}
