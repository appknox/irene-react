import { useId, type ComponentProps } from 'react';

import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { FieldLine } from '@/features/rasp/pages/reports/components/field-line';

/** Props for `TextField`. */
interface TextFieldProps extends Omit<ComponentProps<typeof AkInput>, 'onChange'> {
  label: string;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
}

/** A labelled input, with what is wrong with it or a hint below. */
export function TextField({ label, error, hint, onChange, ...input }: Readonly<TextFieldProps>) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1">
      <AkLabel htmlFor={id} size="small">
        {label}
      </AkLabel>

      <AkInput
        id={id}
        autoComplete="off"
        hasError={Boolean(error)}
        aria-describedby={`${id}-line`}
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />

      <FieldLine id={`${id}-line`} error={error} hint={hint} />
    </div>
  );
}
