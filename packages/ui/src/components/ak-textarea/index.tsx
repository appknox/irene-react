import { type VariantProps } from 'class-variance-authority';
import { type ComponentProps, type ReactNode } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

import { akTextareaVariants } from './variants';

type AkTextareaProps = ComponentProps<'textarea'> &
  VariantProps<typeof akTextareaVariants> & {
    hasError?: boolean;
    errorMessage?: ReactNode;
    wrapperClassName?: string;
  };

/**
 * A field for several lines of text, with its error message underneath.
 *
 * It is the text field's sibling: the same border, radius and error treatment,
 * with the padding a block of text needs rather than a single line's height.
 * It may be dragged taller, but not wider, unless it grows with its text.
 *
 * @param props.variant - `outlined` draws the field's own box; `plain` draws none, for a field
 * inside a frame of the screen's own.
 * @param props.autosize - Grows the field with what is typed, rather than letting it be dragged.
 * @param props.hasError - Colours the border without showing a message.
 * @param props.errorMessage - The message under the field.
 * @param props.wrapperClassName - Classes for the wrapper.
 */
function AkTextarea({
  className,
  wrapperClassName,
  variant,
  autosize,
  hasError,
  errorMessage,
  'aria-invalid': ariaInvalid,
  ...props
}: AkTextareaProps) {
  const invalid = hasError || Boolean(errorMessage) || ariaInvalid;

  return (
    <div className={cn('grid w-full gap-1', wrapperClassName)}>
      <textarea
        data-slot="textarea"
        aria-invalid={invalid}
        data-variant={variant ?? 'outlined'}
        className={cn(akTextareaVariants({ variant, autosize }), className)}
        {...props}
      />

      {errorMessage && (
        <p className="flex items-start gap-1 text-sm text-danger" data-slot="textarea-error">
          <AkIcon name="material-symbols:cancel" className="mt-0.5 size-3.5 shrink-0" />
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export { AkTextarea };
