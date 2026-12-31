import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

/** The value of a filter that narrows nothing, since a select's item cannot be empty. */
const ANY = 'any';

/** Props for `RaspFilterSelect`. */
interface RaspFilterSelectProps<T extends string> {
  label: string;
  anyLabel: string;
  value: string;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T | '') => void;
}

/**
 * One filter of a list, whose first option narrows nothing.
 *
 * @param props.label - What it filters by, for a screen reader.
 * @param props.anyLabel - What the option that narrows nothing reads.
 * @param props.value - The option chosen; empty narrows nothing.
 * @param props.options - What it can be narrowed to.
 * @param props.onChange - Called with the option chosen, empty for none.
 */
export function RaspFilterSelect<T extends string>({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: Readonly<RaspFilterSelectProps<T>>) {
  return (
    <AkSelect
      value={value || ANY}
      onValueChange={(next) =>
        onChange(options.find((option) => option.value === next)?.value ?? '')
      }
    >
      <AkSelectTrigger aria-label={label} className="h-9 w-44">
        <AkSelectValue />
      </AkSelectTrigger>

      <AkSelectContent position="popper">
        <AkSelectItem value={ANY}>{anyLabel}</AkSelectItem>

        {options.map((option) => (
          <AkSelectItem key={option.value} value={option.value}>
            {option.label}
          </AkSelectItem>
        ))}
      </AkSelectContent>
    </AkSelect>
  );
}
