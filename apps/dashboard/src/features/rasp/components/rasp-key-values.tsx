import type { ReactNode } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

/** One fact of a `RaspKeyValues` list. */
export interface RaspKeyValue {
  id: string;
  label: ReactNode;
  value: ReactNode;
}

/**
 * A short list of facts about one thing, each named on the left: a build's
 * source and mode, a review before a build starts.
 *
 * @param props.rows - The facts, in order.
 */
export function RaspKeyValues({ rows }: Readonly<{ rows: RaspKeyValue[] }>) {
  return (
    <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-2" data-test-rasp-key-values>
      {rows.map((row) => (
        <div key={row.id} className="contents" data-test-rasp-key-value={row.id}>
          <AkTypography tag="dt" variant="body2" color="textSecondary">
            {row.label}
          </AkTypography>

          <AkTypography tag="dd" variant="body2" breakWord className="min-w-0">
            {row.value}
          </AkTypography>
        </div>
      ))}
    </dl>
  );
}
