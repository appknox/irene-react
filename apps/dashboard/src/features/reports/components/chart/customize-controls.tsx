import { useId, type ComponentProps, type ReactNode } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { AkInput } from '@irene/ui/ak-input';
import { AkToggle } from '@irene/ui/ak-toggle';
import { cn } from '@irene/ui/cn';

interface SectionProps {
  title: string;
  /** What the section is set to at a glance, on the right of its name: "Platform", "3 of 4 shown". */
  summary?: ReactNode;
  children: ReactNode;
}

/**
 * One of the panel's sections, as the design stacks them: its name in bold
 * with a short summary on the right, its settings under it, and a line below.
 *
 * @param props.title - The section's name.
 * @param props.summary - What it is set to, in a few words.
 * @param props.children - Its settings.
 */
export function Section({ title, summary, children }: Readonly<SectionProps>) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="border-b border-border"
      data-test-customize-section={title}
    >
      <div className="flex items-center justify-between gap-3 px-4.5 py-3.5">
        <h3 id={id} className="m-0 shrink-0 text-md leading-4.5 font-bold text-foreground">
          {title}
        </h3>

        {summary && (
          <span
            className="
              flex min-w-0 items-center gap-2 truncate text-sm leading-4.5 text-foreground-muted
            "
          >
            {summary}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 px-4.5 pb-4">{children}</div>
    </section>
  );
}

interface FieldProps {
  label: string;
  /** The control's id, so the label names it; left out when the control names itself. */
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}

/**
 * A setting with its name above the control and an optional line of help
 * under it.
 *
 * @param props.label - The setting's name.
 * @param props.htmlFor - The control's id.
 * @param props.hint - A line of help.
 * @param props.children - The control.
 */
export function Field({ label, htmlFor, hint, children }: Readonly<FieldProps>) {
  const name = <span className="text-sm leading-4.5 text-neutral-700">{label}</span>;

  return (
    <div className="flex flex-col gap-1">
      {htmlFor ? <label htmlFor={htmlFor}>{name}</label> : name}

      {children}

      {hint && <span className="text-xs leading-4 text-foreground-muted">{hint}</span>}
    </div>
  );
}

interface ToggleRowProps extends Omit<ComponentProps<typeof AkToggle>, 'aria-label'> {
  label: string;
  hint?: ReactNode;
  /** Something beside the switch, such as the goal line's value. */
  extra?: ReactNode;
}

/**
 * A setting that is on or off: its name and an optional line of help, with
 * the switch on the right.
 *
 * @param props.label - The setting's name, which also names the switch.
 * @param props.hint - A line of help under the name.
 * @param props.extra - A control beside the switch.
 */
export function ToggleRow({ label, hint, extra, ...toggle }: Readonly<ToggleRowProps>) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col">
        <span className="text-md leading-4.5 text-foreground">{label}</span>

        {hint && <span className="text-xs leading-4 text-foreground-muted">{hint}</span>}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {extra}

        <AkToggle size="small" aria-label={label} {...toggle} />
      </div>
    </div>
  );
}

/**
 * The panel's small switch, for a control that is not a row of its own.
 *
 * @param props - The toggle's props: checked, onCheckedChange, aria-label, disabled.
 */
export function Switch(props: Readonly<ComponentProps<typeof AkToggle>>) {
  return <AkToggle size="small" {...props} />;
}

/**
 * The panel's text and number field: the design system's field at the height
 * of the panel's selects, so a row of settings lines up.
 *
 * @param props - The field's props; className and wrapperClassName add to the panel's own.
 */
export function FieldInput({
  className,
  wrapperClassName,
  ...props
}: Readonly<ComponentProps<typeof AkInput>>) {
  return (
    <AkInput
      wrapperClassName={cn('*:data-[slot=input-field]:h-8', wrapperClassName)}
      className={cn('px-2.5 text-md placeholder:text-md', className)}
      {...props}
    />
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  hint?: ReactNode;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/**
 * A choice from a list, named above and as wide as the panel.
 *
 * @param props.label - The setting's name.
 * @param props.value - The chosen option.
 * @param props.options - The options, any of them disabled.
 * @param props.hint - A line of help under it.
 * @param props.disabled - Keeps it where it is.
 * @param props.onChange - Receives the chosen option.
 */
export function SelectField({
  label,
  value,
  options,
  hint,
  disabled,
  onChange,
}: Readonly<SelectFieldProps>) {
  const id = useId();

  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <AkSelect value={value} disabled={disabled} onValueChange={onChange}>
        <AkSelectTrigger id={id} className="w-full pl-2.5 text-md">
          <AkSelectValue />
        </AkSelectTrigger>

        <AkSelectContent>
          {options.map((option) => (
            <AkSelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="text-md"
            >
              {option.label}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </Field>
  );
}
