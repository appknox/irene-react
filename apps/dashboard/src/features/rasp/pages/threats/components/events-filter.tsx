import { AkLabel } from '@irene/ui/ak-label';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

/** The value a filter takes when it narrows nothing; a select item cannot be empty. */
export const RASP_ANY = 'any';

/** One choice of a filter. */
export interface RaspFilterOption {
  value: string;
  label: string;
}

/** Props for `RaspEventsFilter`. */
interface RaspEventsFilterProps {
  id: string;
  label: string;
  anyLabel: string;
  value: string | undefined;
  options: RaspFilterOption[];
  onChange: (value: string | undefined) => void;
}

/**
 * One filter of the event stream: a labelled select whose first choice narrows
 * nothing. A value the options do not hold, such as an app a link named, is
 * offered too, so the select shows what the stream is filtered by.
 *
 * @param props.id - The id the label names the select by.
 * @param props.label - What it filters.
 * @param props.anyLabel - The choice that narrows nothing, e.g. "All apps".
 * @param props.value - The value chosen, undefined for none.
 * @param props.options - The values offered.
 * @param props.onChange - Called with the value chosen, undefined for none.
 */
export function RaspEventsFilter({
  id,
  label,
  anyLabel,
  value,
  options,
  onChange,
}: Readonly<RaspEventsFilterProps>) {
  const offered =
    value && !options.some((option) => option.value === value)
      ? [{ value, label: value }, ...options]
      : options;

  return (
    <div className="flex w-60 flex-col gap-1">
      <AkLabel id={`${id}-label`} size="small">
        {label}
      </AkLabel>

      <AkSelect
        value={value ?? RASP_ANY}
        onValueChange={(chosen) => onChange(chosen === RASP_ANY ? undefined : chosen)}
      >
        <AkSelectTrigger aria-labelledby={`${id}-label`} className="h-9 w-full">
          <AkSelectValue />
        </AkSelectTrigger>

        <AkSelectContent position="popper">
          <AkSelectItem value={RASP_ANY}>{anyLabel}</AkSelectItem>

          {offered.map((option) => (
            <AkSelectItem key={option.value} value={option.value}>
              {option.label}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}
