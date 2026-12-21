import { memo, type ReactNode } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

/** A column whose value is read as it comes, kept to one line with the whole of it in the title. */
const TextCellContent = function TextCell({ value }: Readonly<{ value: ReactNode }>) {
  return (
    <AkTypography
      tag="span"
      className="block truncate"
      title={typeof value === 'string' ? value : undefined}
      data-test-project-text-cell
    >
      {value}
    </AkTypography>
  );
};

export const TextCell = memo(TextCellContent);
