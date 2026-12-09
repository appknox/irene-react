import type { ReactNode } from 'react';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';

import { ROW_GRID } from './top-issues/describe-issues';

/** How many rows the ranking shows before it is opened out, which the stub stands at. */
const COLLAPSED_ROWS = 5;

/** The four kinds of scan, beside the total they sit with. */
const SCAN_KINDS = 4;

/**
 * One stat tile, standing at the size the real one takes.
 *
 * The label, the mark beside it and the figure below are each stubbed where
 * they sit, so the row does not reflow when the counts arrive.
 *
 * @param props.isWide - Whether it is the total, which spans two columns.
 * @param props.hasSub - Whether the figure carries the name it is called elsewhere.
 * @param props.children - A breakdown below the figure, for the tile that has one.
 */
function StatTileSkeleton({
  isWide = false,
  hasSub = false,
  children,
}: Readonly<{ isWide?: boolean; hasSub?: boolean; children?: ReactNode }>) {
  return (
    <li
      className={`
        flex min-w-0 list-none flex-col justify-start rounded-sm border border-border bg-background
        px-5 py-4 shadow-3
        ${isWide ? 'col-span-2' : ''}
      `}
      data-test-stat-tile-skeleton
    >
      <div className="flex items-center justify-between gap-2">
        <AkSkeleton variant="rectangular" className="h-5 w-24" />

        <AkSkeleton variant="rectangular" className="size-9 shrink-0 rounded-lg" />
      </div>

      <AkSkeleton variant="rectangular" className="mt-1 h-9 w-28" />

      {hasSub && <AkSkeleton variant="rectangular" className="mt-1 h-5 w-20" />}

      {children && <div className="pt-4">{children}</div>}
    </li>
  );
}

/**
 * The headline band, while the counts are still being read.
 *
 * The same six-column grid the counts land in, so nothing moves when they do:
 * the total spans two columns and carries its platform split, and the four
 * kinds of scan take one column each.
 */
export function ScanPostureSkeleton() {
  return (
    <ul className="m-0 grid grid-cols-2 gap-4 p-0 lg:grid-cols-6" data-test-scan-posture-skeleton>
      <StatTileSkeleton isWide>
        <div className="flex flex-col gap-2">
          <AkSkeleton variant="rectangular" className="h-2 w-full rounded-full" />

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {Array.from({ length: 2 }, (_, platform) => (
              <span key={platform} className="flex items-center gap-1.5">
                <AkSkeleton variant="rectangular" className="size-2 rounded-full" />

                <AkSkeleton variant="rectangular" className="h-4 w-24" />
              </span>
            ))}
          </div>
        </div>
      </StatTileSkeleton>

      {Array.from({ length: SCAN_KINDS }, (_, kind) => (
        <StatTileSkeleton key={kind} hasSub />
      ))}
    </ul>
  );
}

/**
 * The calendar's own shape: the summary line, then a strip of weeks per year.
 *
 * Each strip stands at the height the days are drawn at, and the year label
 * above it appears only where the span touches more than one year, so neither
 * the card nor the scale below it moves when the days arrive.
 *
 * @param props.years - How many years the span touches.
 */
export function ActivityCalendarSkeleton({ years }: Readonly<{ years: number }>) {
  const isYearNamed = years > 1;

  return (
    <div className="flex flex-col" data-test-chart-skeleton>
      <AkSkeleton variant="rectangular" className="h-5 w-96 max-w-full" />

      <div className={cn('flex flex-col divide-y divide-divider', isYearNamed ? 'pt-3' : 'pt-1')}>
        {Array.from({ length: years }, (_, strip) => (
          <div key={strip} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
            {isYearNamed && <AkSkeleton variant="rectangular" className="ml-18 h-3 w-8" />}

            <AkSkeleton variant="rectangular" className="h-44 rounded-sm" />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-1.5 pt-3">
        <AkSkeleton variant="rectangular" className="h-3 w-8" />

        {Array.from({ length: 5 }, (_, step) => (
          <AkSkeleton key={step} variant="rectangular" className="size-4 rounded-xs" />
        ))}

        <AkSkeleton variant="rectangular" className="h-3 w-8" />
      </div>
    </div>
  );
}

/**
 * The ranking's own shape: the controls, the column names, then the rows.
 *
 * Every row sits on the grid the real rows sit on, so the columns do not shift
 * sideways when the names and counts arrive.
 */
export function IssuesSkeleton() {
  return (
    <div className="flex flex-col" data-test-issues-skeleton>
      <div
        className="
          flex flex-wrap items-center justify-between gap-3 border-b border-divider-strong px-5
          py-2.5
        "
      >
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: 3 }, (_, pill) => (
            <AkSkeleton key={pill} variant="rectangular" className="h-7.5 w-28 rounded-full" />
          ))}
        </div>

        <AkSkeleton variant="rectangular" className="h-7.5 w-44 rounded-xs" />
      </div>

      <div
        className={`${ROW_GRID} border-b border-divider-strong bg-background-subtle px-5 py-2.5`}
      >
        <AkSkeleton variant="rectangular" className="h-4 w-4" />

        <AkSkeleton variant="rectangular" className="h-4 w-16" />

        <AkSkeleton variant="rectangular" className="h-4 w-20 max-lg:hidden" />

        <AkSkeleton variant="rectangular" className="h-4 w-24 max-lg:hidden" />

        <AkSkeleton
          variant="rectangular"
          className="h-4 w-10 justify-self-end max-lg:col-start-3"
        />
      </div>

      <ul className="m-0 flex list-none flex-col p-0">
        {Array.from({ length: COLLAPSED_ROWS }, (_, row) => (
          <li
            key={row}
            className={`${ROW_GRID} border-t border-border px-5 py-3.5 first:border-t-0`}
          >
            <AkSkeleton variant="rectangular" className="h-4 w-4" />

            <AkSkeleton variant="rectangular" className="h-5 w-full max-w-72" />

            <AkSkeleton variant="rectangular" className="h-5.5 w-24 rounded-sm max-lg:hidden" />

            <AkSkeleton variant="rectangular" className="h-2 w-full rounded-full max-lg:hidden" />

            <AkSkeleton
              variant="rectangular"
              className="h-5 w-12 justify-self-end max-lg:col-start-3"
            />
          </li>
        ))}
      </ul>

      <div className="flex border-t border-border px-5 py-3">
        <AkSkeleton variant="rectangular" className="h-5 w-36" />
      </div>
    </div>
  );
}
