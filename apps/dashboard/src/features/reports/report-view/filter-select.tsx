import type { ComponentPropsWithoutRef } from 'react';

import { cn } from '@irene/ui/cn';
import { AkIcon } from '@irene/ui/ak-icon';

/** One choice in a filter select. */
export interface FilterSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface FilterSelectProps extends Omit<ComponentPropsWithoutRef<'select'>, 'onChange'> {
  value: string;
  options: FilterSelectOption[];
  onChange: (value: string) => void;
}

/**
 * The native select a filter row is made of, as the design draws it: 34px
 * tall with a chevron, filling the space it is given.
 *
 * @param props.value - The chosen value.
 * @param props.options - The choices, in order.
 * @param props.onChange - Receives the chosen value.
 */
export function FilterSelect({ value, options, onChange, className, ...props }: Readonly<FilterSelectProps>) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <select
        value={value}
        className="
          w-full appearance-none truncate rounded-xs border border-border bg-background py-1.75 pr-8
          pl-4 text-base leading-4.25 text-foreground outline-none
          focus:border-neutral-500 focus:shadow-[0_0_0_3px_rgba(0,0,0,0.05)]
        "
        onChange={(event) => onChange(event.target.value)}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>

      <AkIcon
        name="material-symbols:keyboard-arrow-down"
        className="
          pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-neutral-500
        "
      />
    </div>
  );
}
