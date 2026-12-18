import type { ReactNode } from 'react';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

/** Props for `RaspStatTile`. */
interface RaspStatTileProps {
  label: ReactNode;
  value: ReactNode;
  footnote?: ReactNode;
  isLoading?: boolean;
}

/**
 * One figure of a page's key figures: what it counts, the figure, and a line
 * that says what it means or why it is unknown.
 *
 * A figure no contract measures is passed as the word for unknown, never as 0
 * (see `formatRaspMetric`). Tiles sit in a `RaspStatTiles` row.
 *
 * @param props.label - What the figure counts.
 * @param props.value - The figure.
 * @param props.footnote - What it means, its denominator, or a link to more.
 * @param props.isLoading - Stands a placeholder in for the figure while it is read.
 */
export function RaspStatTile({
  label,
  value,
  footnote,
  isLoading = false,
}: Readonly<RaspStatTileProps>) {
  return (
    <div
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-border bg-background p-4"
      data-test-rasp-stat-tile
    >
      <AkTypography variant="body2" fontWeight="medium" color="textSecondary">
        {label}
      </AkTypography>

      {isLoading ? (
        <AkSkeleton className="h-8 w-20" />
      ) : (
        <AkTypography tag="div" variant="h3" breakWord data-test-rasp-stat-tile-value>
          {value}
        </AkTypography>
      )}

      {footnote && (
        <AkTypography
          tag="div"
          variant="body2"
          color="textSecondary"
          data-test-rasp-stat-tile-footnote
        >
          {footnote}
        </AkTypography>
      )}
    </div>
  );
}

/**
 * The row of a page's key figures, wrapping to as many columns as fit.
 *
 * @param props.children - The `RaspStatTile`s.
 */
export function RaspStatTiles({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div
      className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4"
      data-test-rasp-stat-tiles
    >
      {children}
    </div>
  );
}
