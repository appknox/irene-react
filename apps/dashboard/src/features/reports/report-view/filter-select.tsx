import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { cn } from '@irene/ui/cn';

/** One choice in a filter select. */
export interface FilterSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface FilterSelectProps {
  value: string;
  options: FilterSelectOption[];
  onChange: (value: string) => void;
  /** Shown while nothing is chosen, which is an empty value. */
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
}

/**
 * The select a filter row is made of: the design system's, 34px tall, filling
 * the space it is given. An option may be disabled, and an empty value means
 * nothing is chosen, which shows the placeholder.
 *
 * @param props.value - The chosen value, or an empty string for none.
 * @param props.options - The choices, in order.
 * @param props.onChange - Receives the chosen value.
 * @param props.placeholder - What shows while nothing is chosen.
 * @param props.className - Classes for the trigger's wrapper.
 */
export function FilterSelect({
  value,
  options,
  onChange,
  placeholder,
  className,
  ...props
}: Readonly<FilterSelectProps>) {
  return (
    <div className={cn('min-w-0', className)}>
      <AkSelect value={value === '' ? undefined : value} onValueChange={onChange}>
        <AkSelectTrigger
          aria-label={props['aria-label']}
          className="h-8.5 w-full min-w-0 bg-background pl-3 leading-4.25 data-[size=default]:h-8.5"
        >
          <AkSelectValue placeholder={placeholder} />
        </AkSelectTrigger>

        <AkSelectContent position="popper" className="max-h-72 border-border">
          {options
            .filter((option) => option.value !== '')
            .map((option) => (
              <AkSelectItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="
                  focus:bg-hover-light focus:text-foreground
                  data-[state=checked]:bg-primary/20
                  [&_[data-slot=select-item-indicator]]:hidden
                "
              >
                {option.label}
              </AkSelectItem>
            ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}
