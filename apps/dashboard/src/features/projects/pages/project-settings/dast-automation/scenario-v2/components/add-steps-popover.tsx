import {
  AkPopover,
  AkPopoverClose,
  AkPopoverContent,
  AkPopoverTrigger,
} from '@irene/ui/ak-popover';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { STEP_ACTION_CONFIGS, type StepActionConfig } from '../utils/step-actions';

interface AddStepsPopoverProps {
  disabled?: boolean;
  onAdd: (config: StepActionConfig) => void;
}

/**
 * The control that adds one step, and the list of actions it offers.
 *
 * @param props.disabled - Whether a step may be added at all.
 * @param props.onAdd - Called with the action the reader picked.
 */
export function AddStepsPopover({ disabled, onAdd }: Readonly<AddStepsPopoverProps>) {
  return (
    <AkPopover>
      <AkPopoverTrigger asChild>
        <AkButton
          variant="outlined"
          disabled={disabled}
          className="
            h-7.5 min-w-22.5 rounded-sm border-dashed bg-primary/5 text-md
            disabled:not-data-loading:border-primary disabled:not-data-loading:text-primary
            disabled:opacity-50
          "
          leftIcon={<AkIcon name="material-symbols:add" size="small" color="primary" />}
          data-test-scenario-v2-add-step
        >
          {akMT('steps')}
        </AkButton>
      </AkPopoverTrigger>

      <AkPopoverContent align="start" className="min-w-55 px-0 py-2">
        <div className="flex flex-col">
          {STEP_ACTION_CONFIGS.map((config) => (
            <AkPopoverClose key={config.action} asChild>
              <button
                type="button"
                className="
                  flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5
                  hover:bg-hover-light
                "
                onClick={() => onAdd(config)}
                data-test-scenario-v2-add-step-option
              >
                <AkIcon name={config.icon} size="small" />

                <AkTypography variant="body2">{akMT(config.label)}</AkTypography>
              </button>
            </AkPopoverClose>
          ))}
        </div>
      </AkPopoverContent>
    </AkPopover>
  );
}
