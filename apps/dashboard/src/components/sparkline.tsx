/** The room kept above and below the line, so its stroke and dot are not cut. */
const INSET = 3;

/** Props for `Sparkline`. */
interface SparklineProps {
  trend: number[];
  label: string;
  width?: number;
  height?: number;
  dotColor?: string;
}

/**
 * How high each value sits: the lowest at the bottom and the highest at the
 * top. A trend that never moves is a level line, along the bottom at zero and
 * through the middle at anything else.
 */
function heightsOf(trend: number[], height: number) {
  const low = Math.min(...trend);
  const span = Math.max(...trend) - low;
  const level = low === 0 ? 0 : 0.5;

  return trend.map((value) => {
    const share = span === 0 ? level : (value - low) / span;

    return height - INSET - share * (height - 2 * INSET);
  });
}

/**
 * A few values over time as one small line, beside the figure they add up to.
 *
 * @param props.trend - The values, oldest first. Fewer than two draw nothing.
 * @param props.label - The numbers in words, for a reader who cannot see the line.
 * @param props.width - The line's width in pixels.
 * @param props.height - The line's height in pixels.
 * @param props.dotColor - A CSS colour for a dot at the latest value. No dot unless set.
 */
export function Sparkline({
  trend,
  label,
  width = 120,
  height = 32,
  dotColor,
}: Readonly<SparklineProps>) {
  if (trend.length < 2) {
    return null;
  }

  const heights = heightsOf(trend, height);

  const path = heights
    .map((y, at) => `${at ? 'L' : 'M'}${(at * width) / (trend.length - 1)},${y}`)
    .join(' ');

  return (
    <svg
      viewBox={`-4 0 ${width + 8} ${height}`}
      width={width}
      height={height}
      className="block shrink-0 overflow-visible"
      role="img"
      aria-label={label}
      data-test-sparkline
    >
      <path
        d={path}
        fill="none"
        stroke="var(--color-neutral-500)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {dotColor && (
        <circle
          cx={width}
          cy={heights[heights.length - 1]}
          r={4}
          fill={dotColor}
          stroke="var(--color-white)"
          strokeWidth={2}
          data-test-sparkline-dot
        />
      )}
    </svg>
  );
}
