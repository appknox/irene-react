import type { ReactNode } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface InputErrorProps {
  message: string;
  children: ReactNode;
}

/**
 * Wraps one control, and marks it when what was typed is not accepted.
 *
 * The message is in a tooltip rather than under the control, because the row is
 * a table and a message beneath it would push the rows apart.
 *
 * @param props.message - What is wrong, already translated. Nothing means the value is good.
 * @param props.children - The control itself.
 */
export function InputError({ message, children }: Readonly<InputErrorProps>) {
  return (
    <div
      className={cn(
        'relative flex w-full items-center',
        message === ''
          ? `
            **:data-[slot=input-field]:border-divider
            **:data-[slot=select-trigger]:border-divider
            group-hover:**:data-[slot=input-field]:bg-background
            group-hover:**:data-[slot=select-trigger]:bg-background
          `
          : `
            **:data-[slot=input-field]:bg-danger/5
            **:data-[slot=select-icon]:hidden
            **:data-[slot=select-trigger]:border-danger **:data-[slot=select-trigger]:bg-danger/5
          `
      )}
    >
      {children}

      {message !== '' && (
        <span
          className="absolute top-1/2 right-2 flex h-4 -translate-y-1/2 items-center"
          data-test-scenario-v2-step-error
        >
          <AkTooltip
            arrow
            side="top"
            title={
              <AkTypography variant="body2" align="center" color="inherit" className="max-w-50">
                {message}
              </AkTypography>
            }
          >
            <AkIcon name="material-symbols:error" size="small" color="error" />
          </AkTooltip>
        </span>
      )}
    </div>
  );
}
