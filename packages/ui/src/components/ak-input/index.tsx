import { useState, type ComponentProps, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

type AkInputProps = ComponentProps<'input'> & {
  hasError?: boolean;
  errorMessage?: ReactNode;
  wrapperClassName?: string;
  fieldClassName?: string;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
};

/**
 * A text field, with its error message underneath when it has one.
 *
 * A `password` field carries a control that reveals what was typed, since a
 * field nobody can read is where typos go unnoticed. It is a button rather than
 * a toggle on the field itself, so the browser keeps treating the field as a
 * password until the user asks otherwise.
 *
 * @param props.hasError - Colours the border without showing a message.
 * @param props.errorMessage - The message under the field.
 * @param props.className - Classes for the field itself, inside the box drawn around it.
 * @param props.wrapperClassName - Classes for the wrapper, which is what lays the field out.
 * @param props.fieldClassName - Classes for the box drawn around the field, such as a height or
 * border colour of its own.
 * @param props.leftAdornment - Something drawn inside the field's leading edge, such as a search
 * icon, beside the text rather than over it.
 * @param props.rightAdornment - A control drawn inside the field's trailing edge, such as a
 * copy button. A password field draws its own reveal control there instead.
 */
function AkInput({
  className,
  wrapperClassName,
  fieldClassName,
  type,
  hasError,
  errorMessage,
  leftAdornment,
  rightAdornment,
  'aria-invalid': ariaInvalid,
  ...props
}: AkInputProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  // Keeps an explicit false from the form control, which a screen reader reads as valid.
  const invalid = hasError || Boolean(errorMessage) || ariaInvalid;
  const isPassword = type === 'password';
  const inputType = isPassword && isRevealed ? 'text' : type;

  return (
    <div className={cn('grid w-full gap-1', wrapperClassName)}>
      {/*
        The controls sit beside the text rather than over it, so what is typed is never
        hidden behind them: the box is drawn around both, and the field takes what is
        left. It is how irene lays its own text field out.
      */}
      <div
        data-slot="input-field"
        className={cn(
          'flex h-9 w-full min-w-0 items-center rounded-sm border border-input bg-transparent',
          'shadow-xs transition-[color,box-shadow]',
          `
            focus-within:border-border-strong focus-within:ring-[3px]
            focus-within:ring-border-strong/40
          `,
          'has-[input:disabled]:cursor-not-allowed has-[input:disabled]:border-neutral-100',
          'has-[input:disabled]:bg-neutral-100',
          `
            has-[input[aria-invalid=true]]:border-danger
            has-[input[aria-invalid=true]]:ring-danger/20
          `,
          'dark:bg-input/30',
          fieldClassName
        )}
      >
        {leftAdornment && (
          <span data-slot="input-left-adornment" className="flex shrink-0 items-center pl-3">
            {leftAdornment}
          </span>
        )}

        <input
          type={inputType}
          data-slot="input"
          aria-invalid={invalid}
          className={cn(
            'h-full w-full min-w-0 bg-transparent px-3 py-1 text-base outline-none',
            'selection:bg-primary selection:text-primary-foreground',
            `
              file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm
              file:font-medium
            `,
            'file:text-foreground placeholder:text-base placeholder:text-muted-foreground',
            'disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-foreground',
            className
          )}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setIsRevealed((revealed) => !revealed)}
            aria-label={isRevealed ? akMT('hidePassword') : akMT('showPassword')}
            aria-pressed={isRevealed}
            disabled={props.disabled}
            data-slot="input-reveal"
            className={cn(
              'flex shrink-0 cursor-pointer items-center px-3 text-foreground-muted',
              'transition-colors hover:text-foreground disabled:pointer-events-none'
            )}
          >
            <AkIcon
              name={isRevealed ? 'material-symbols:visibility-off' : 'material-symbols:visibility'}
              className="size-4"
            />
          </button>
        )}

        {!isPassword && rightAdornment && (
          <span data-slot="input-adornment" className="flex shrink-0 items-center pr-1">
            {rightAdornment}
          </span>
        )}
      </div>

      {errorMessage && (
        <p className="flex items-start gap-1 text-sm text-danger" data-slot="input-error">
          <AkIcon name="material-symbols:cancel" className="mt-0.5 size-3.5 shrink-0" />
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export { AkInput };
