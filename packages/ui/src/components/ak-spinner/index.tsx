import type { ComponentProps } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

/**
 * The spinner shown while something is loading.
 *
 * It is drawn in the primary colour, as irene draws its own loader, and
 * `text-current` hands it back to whatever it sits in — the text of a filled
 * button, for one.
 *
 * @param props.className - Sets the size and the colour, which default to the text size and the primary.
 */
function AkSpinner({ className, ...props }: Readonly<Omit<ComponentProps<typeof AkIcon>, 'name'>>) {
  return (
    <AkIcon
      name="lucide:loader-circle"
      role="status"
      aria-label="Loading"
      aria-hidden={false}
      className={cn('size-4 animate-spin text-primary', className)}
      {...props}
    />
  );
}

export { AkSpinner };
