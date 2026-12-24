import type { KeyboardEvent, ReactNode } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface OptionMarkProps {
  checked: boolean;
  multi: boolean;
}

/** The circle or box before an option, drawn only: the row around it carries the role. */
function OptionMark({ checked, multi }: Readonly<OptionMarkProps>) {
  return (
    <span
      aria-hidden
      className={cn(
        'mt-0.5 flex size-4 shrink-0 items-center justify-center border',
        multi ? 'rounded-xs' : 'rounded-full',
        checked ? 'border-primary bg-primary text-white' : 'border-border-strong bg-background'
      )}
    >
      {checked && multi && <AkIcon name="material-symbols:check" className="size-3" />}
      {checked && !multi && <span className="size-1.5 rounded-full bg-white" />}
    </span>
  );
}

interface OptionRowProps {
  label: string;
  description?: string;
  checked: boolean;
  multi: boolean;
  disabled?: boolean;
  onToggle: () => void;
  /** Rendered under the label, inside the row: the input an "Other" answer is typed in. */
  children?: ReactNode;
}

/**
 * One answer to pick, as a full-width row: a radio in a single-choice
 * question, a checkbox in a multiple-choice one. The whole row is the control,
 * so a click anywhere on it toggles it, and so do Space and Enter.
 *
 * @param props.label - The answer.
 * @param props.description - What choosing it means.
 * @param props.checked - Whether it is chosen.
 * @param props.multi - Whether the question takes several answers.
 * @param props.disabled - Whether nothing can be chosen.
 * @param props.onToggle - Chooses or unchooses it.
 * @param props.children - Content under the label, shown while it is chosen.
 */
export function OptionRow({
  label,
  description,
  checked,
  multi,
  disabled = false,
  onToggle,
  children,
}: Readonly<OptionRowProps>) {
  const onKeyDown = (event: KeyboardEvent) => {
    const isToggleKey =
      event.key === ' ' || (event.key === 'Enter' && !event.metaKey && !event.ctrlKey);

    if (isToggleKey && event.target === event.currentTarget) {
      event.preventDefault();
      onToggle();
    }
  };

  return (
    <div
      className={cn(
        'border-b border-border last:border-b-0',
        checked ? 'bg-primary/5' : 'hover:bg-hover-light'
      )}
      data-test-option-row
    >
      <div
        role={multi ? 'checkbox' : 'radio'}
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        className={cn(
          `
            flex cursor-pointer items-start gap-3 px-4 py-3 text-left
            focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none
            focus-visible:ring-inset
          `,
          disabled && 'cursor-not-allowed opacity-60'
        )}
        onClick={disabled ? undefined : onToggle}
        onKeyDown={disabled ? undefined : onKeyDown}
      >
        <OptionMark checked={checked} multi={multi} />

        <span className="flex min-w-0 flex-col">
          <AkTypography tag="span" variant="body2">
            {label}
          </AkTypography>

          {description && (
            <AkTypography
              tag="span"
              variant="body3"
              color="textSecondary"
              className="mt-0.5 leading-snug"
            >
              {description}
            </AkTypography>
          )}
        </span>
      </div>

      {children && <div className="pr-4 pb-3 pl-11">{children}</div>}
    </div>
  );
}
