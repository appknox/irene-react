import { useId } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { AkLabel } from '@irene/ui/ak-label';

/** A labelled select of a few choices. */
export function Choice({
  label,
  value,
  options,
  onChange,
}: Readonly<{
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}>) {
  const labelId = useId();

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <AkLabel id={labelId} size="small">
        {label}
      </AkLabel>

      <AkSelect value={value} onValueChange={onChange}>
        <AkSelectTrigger aria-labelledby={labelId} className="h-9 w-full">
          <AkSelectValue />
        </AkSelectTrigger>

        <AkSelectContent position="popper">
          {options.map((option) => (
            <AkSelectItem key={option.value} value={option.value}>
              {option.label}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}
