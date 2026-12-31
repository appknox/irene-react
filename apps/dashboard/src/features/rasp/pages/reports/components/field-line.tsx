import type { ReactNode } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

/** A line under a field: what is wrong with it, or how to fill it in. */
export const FieldLine = ({
  id,
  error,
  hint,
}: Readonly<{ id: string; error?: ReactNode; hint?: ReactNode }>) => (
  <AkTypography id={id} variant="body2" color={error ? 'error' : 'textSecondary'} breakWord>
    {error ?? hint}
  </AkTypography>
);
