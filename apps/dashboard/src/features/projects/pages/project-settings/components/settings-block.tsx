import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface SettingsBlockProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  fullWidth?: boolean;
  children: ReactNode;
}

/**
 * One block of a settings tab: a heading, what it sets, and the control itself.
 *
 * @param props.title - What the block sets.
 * @param props.description - What the setting does, omitted where the control states it.
 * @param props.action - A control drawn beside the heading, such as one that opens a drawer.
 * @param props.fullWidth - Whether the block spans the page rather than three quarters of it.
 * @param props.children - The block's own content.
 */
export function SettingsBlock({
  title,
  description,
  action,
  fullWidth = false,
  children,
}: Readonly<SettingsBlockProps>) {
  return (
    <section
      className={cn('flex flex-col gap-3.5 px-5.25 py-3.5', fullWidth ? 'w-full' : 'w-9/12')}
      aria-label={title}
    >
      <div className="flex w-full items-center justify-between">
        <div className="flex flex-col gap-1">
          <AkTypography tag="h3" variant="h5">
            {title}
          </AkTypography>

          {description !== undefined && (
            <AkTypography variant="body2" color="textSecondary">
              {description}
            </AkTypography>
          )}
        </div>

        {action}
      </div>

      {children}
    </section>
  );
}
