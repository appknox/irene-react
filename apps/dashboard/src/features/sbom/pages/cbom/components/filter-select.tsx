import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

/* A select cannot hold an empty value, so choosing no filter is an option of its own. */
const ALL = 'all';

interface FilterSelectProps<TValue extends string> {
  label: string;
  allLabel: string;
  options: readonly TValue[];
  optionLabel: (option: TValue) => string;
  value: TValue | undefined;
  onChange: (value: TValue | undefined) => void;
}

/**
 * One of the toolbar's filters: everything, or one of a few values.
 *
 * @param props.label - What is being filtered, for a screen reader; the choice is all that is drawn.
 * @param props.allLabel - What the control reads while nothing is filtered out.
 * @param props.options - The values to choose from.
 * @param props.optionLabel - What a value is called.
 * @param props.value - The value chosen, or undefined for all of them.
 * @param props.onChange - Called with the value chosen, or undefined for all of them.
 */
export function FilterSelect<TValue extends string>({
  label,
  allLabel,
  options,
  optionLabel,
  value,
  onChange,
}: Readonly<FilterSelectProps<TValue>>) {
  return (
    <AkSelect
      value={value ?? ALL}
      onValueChange={(chosen) => onChange(options.find((option) => option === chosen))}
    >
      <AkSelectTrigger
        aria-label={label}
        className="w-44 rounded-xs border-border bg-background"
        data-test-cbom-filter
      >
        <AkSelectValue />
      </AkSelectTrigger>

      <AkSelectContent>
        <AkSelectItem value={ALL}>{allLabel}</AkSelectItem>

        {options.map((option) => (
          <AkSelectItem key={option} value={option}>
            {optionLabel(option)}
          </AkSelectItem>
        ))}
      </AkSelectContent>
    </AkSelect>
  );
}
