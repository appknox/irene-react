import { useId } from 'react';

import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

/** One card: what it chooses, its name, and what it means. */
export interface RaspChoice<Value extends string> {
  value: Value;
  name: string;
  hint?: string;
  isDisabled?: boolean;
}

/** Props for `ChoiceCards`. */
interface ChoiceCardsProps<Value extends string> {
  label: string;
  value: Value | null;
  choices: Array<RaspChoice<Value>>;
  isDisabled?: boolean;
  className?: string;
  onChange: (value: Value) => void;
}

/**
 * A choice between a few things that each need a line of explanation, one card
 * for each.
 *
 * @param props.label - What is chosen, for a screen reader.
 * @param props.value - What is chosen now; null for nothing yet.
 * @param props.choices - The cards, in order.
 * @param props.isDisabled - Holds the whole choice as it is.
 * @param props.className - Classes that lay the cards out.
 * @param props.onChange - Called with the card chosen.
 */
export function ChoiceCards<Value extends string>({
  label,
  value,
  choices,
  isDisabled,
  className,
  onChange,
}: Readonly<ChoiceCardsProps<Value>>) {
  const id = useId();

  return (
    <AkRadioGroup
      aria-label={label}
      value={value ?? ''}
      disabled={isDisabled}
      onValueChange={(next) => {
        const chosen = choices.find((choice) => choice.value === next);

        if (chosen) {
          onChange(chosen.value);
        }
      }}
      className={cn('grid items-stretch gap-3', className)}
    >
      {choices.map((choice) => (
        <label
          key={choice.value}
          htmlFor={`${id}-${choice.value}`}
          className="
            flex cursor-pointer items-start gap-3 rounded-lg border border-border p-4
            has-data-disabled:cursor-default
            has-data-[state=checked]:border-primary
          "
        >
          <AkRadio
            id={`${id}-${choice.value}`}
            value={choice.value}
            disabled={choice.isDisabled}
            aria-labelledby={`${id}-${choice.value}-name`}
            aria-describedby={choice.hint ? `${id}-${choice.value}-hint` : undefined}
          />

          <span className="flex min-w-0 flex-col gap-1">
            <AkTypography tag="span" id={`${id}-${choice.value}-name`} variant="subtitle2">
              {choice.name}
            </AkTypography>

            {choice.hint && (
              <AkTypography
                tag="span"
                id={`${id}-${choice.value}-hint`}
                variant="body2"
                color="textSecondary"
              >
                {choice.hint}
              </AkTypography>
            )}
          </span>
        </label>
      ))}
    </AkRadioGroup>
  );
}
