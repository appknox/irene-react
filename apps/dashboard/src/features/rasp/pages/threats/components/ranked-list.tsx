import { Link, type LinkOptions } from '@tanstack/react-router';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

/** One row of a ranking, which leads to what it counts. */
export interface RankedRow {
  id: string;
  name: string;
  count: number;
  fill: string;
  link: Pick<LinkOptions, 'to' | 'params' | 'search'>;
}

/**
 * A ranking as bars, the first the longest.
 *
 * @param props.rows - The rows, highest count first.
 */
export function RankedList({ rows }: Readonly<{ rows: RankedRow[] }>) {
  const most = Math.max(...rows.map(({ count }) => count));

  return (
    <ol className="flex flex-col gap-3 p-4">
      {rows.map(({ id, name, count, fill, link }) => (
        <li key={id}>
          <Link
            {...link}
            className="flex flex-col gap-1 rounded-sm hover:bg-hover-light"
            data-test-rasp-ranked-row
          >
            <span className="flex justify-between gap-3">
              <span className="truncate" title={name}>
                {name}
              </span>

              <span title={formatRaspCount(count)}>{formatRaspCompactCount(count)}</span>
            </span>

            <span aria-hidden className="block h-4.5 overflow-hidden rounded-sm bg-divider">
              <span
                className={cn('block h-full rounded-sm', fill)}
                style={{ width: `${(count / most) * 100}%` }}
              />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Five rows of a name, a track and a number. */
export const RankedListSkeleton = () => (
  <div className="flex flex-col gap-3 p-4">
    {['45%', '60%', '35%', '50%', '40%'].map((width) => (
      <div key={width} className="flex flex-col gap-1">
        <span className="flex h-5.25 items-center justify-between">
          <AkSkeleton className="h-4" width={width} />

          <AkSkeleton className="h-4 w-8" />
        </span>

        <AkSkeleton className="h-4.5 w-full" />
      </div>
    ))}
  </div>
);
