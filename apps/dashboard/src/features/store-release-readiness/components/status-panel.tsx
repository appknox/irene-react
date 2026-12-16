import type { ComponentProps, ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

type StatusPanelProps = ComponentProps<'div'> & {
  heading: ReactNode;
  description?: ReactNode;
  illustration: ReactNode;
  action?: ReactNode;
  transparentBackground?: boolean;
};

/**
 * A full-width message with an illustration, for a list or a scan with nothing
 * to show yet, or that could not be read.
 *
 * @param props.heading - What the state is.
 * @param props.description - What the user can do about it, if anything need be said.
 * @param props.illustration - The picture above the heading.
 * @param props.action - A control under the text, such as a retry.
 * @param props.transparentBackground - Draws it on the surface it sits in, with less space around it.
 */
export function StatusPanel({
  heading,
  description,
  illustration,
  action,
  transparentBackground = false,
  className,
  ...props
}: Readonly<StatusPanelProps>) {
  return (
    <div
      className={cn(
        'w-full',
        transparentBackground ? 'bg-transparent py-3.5' : 'bg-background py-10.5',
        className
      )}
      data-test-store-release-readiness-status
      {...props}
    >
      <div
        className={cn(
          'flex w-full flex-col items-center',
          transparentBackground ? 'py-3.5' : 'my-10.5 py-10.5'
        )}
      >
        {illustration}

        <div className="mt-5.25 flex w-125 max-w-full flex-col items-center gap-2.75">
          <AkTypography
            variant="h5"
            align="center"
            data-test-store-release-readiness-status-heading
          >
            {heading}
          </AkTypography>

          {description && (
            <AkTypography align="center" data-test-store-release-readiness-status-description>
              {description}
            </AkTypography>
          )}

          {action}
        </div>
      </div>
    </div>
  );
}
