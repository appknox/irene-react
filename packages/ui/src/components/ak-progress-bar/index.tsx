import { cn } from '@irene/ui/cn';
import { akProgressBarSegmentVariants } from './variants';

/** A part of the bar narrower than this percent is left out rather than drawn as a hairline. */
const SLIVER_EPSILON = 0.05;

/** The bar's full width, in percent. */
const PROGRESS_FULL = 100;

type AkProgressBarSegment = {
  key: string;
  /** Splits the percent the `share` segments leave over, in proportion to the other counts. */
  count?: number;
  /** A fixed percent of the bar. Takes precedence over `count`. */
  share?: number;
  striped?: boolean;
  /** The segment's colour, as token classes. */
  className: string;
};

type AkProgressBarProps = {
  segments: AkProgressBarSegment[];
  label: string;
  className?: string;
};

/**
 * A bar split into coloured segments, for a total divided between outcomes.
 *
 * A segment with a `share` takes that percent; the rest split what remains in
 * proportion to their `count`. A segment with neither, or too narrow to see,
 * is not drawn.
 *
 * @param props.segments - The parts, in the order they are drawn.
 * @param props.label - What the bar shows, read out to assistive technology.
 * @param props.className - Sets the width and height.
 */
function AkProgressBar({ segments, label, className }: Readonly<AkProgressBarProps>) {
  const shareOf = (segment: AkProgressBarSegment) => Math.max(0, segment.share ?? 0);

  const countOf = (segment: AkProgressBarSegment) =>
    shareOf(segment) > 0 ? 0 : Math.max(0, segment.count ?? 0);

  const reserved = Math.min(
    PROGRESS_FULL,
    segments.reduce((sum, segment) => sum + shareOf(segment), 0)
  );

  const remainder = PROGRESS_FULL - reserved;
  const totalCount = segments.reduce((sum, segment) => sum + countOf(segment), 0);

  const widthOf = (segment: AkProgressBarSegment) =>
    shareOf(segment) || (totalCount > 0 ? (countOf(segment) / totalCount) * remainder : 0);

  return (
    <div
      role="img"
      aria-label={label}
      data-slot="progress-bar"
      className={cn('flex h-2 w-full overflow-hidden rounded-full', className)}
    >
      {segments.map((segment) => {
        const width = widthOf(segment);

        if (width <= SLIVER_EPSILON) {
          return null;
        }

        return (
          <div
            key={segment.key}
            data-segment={segment.key}
            data-striped={segment.striped ? '' : undefined}
            style={{ width: `${width}%` }}
            className={cn(
              akProgressBarSegmentVariants({ striped: Boolean(segment.striped) }),
              segment.className
            )}
          />
        );
      })}
    </div>
  );
}

export { AkProgressBar, type AkProgressBarSegment, type AkProgressBarProps };
