import type { ChartLayout, ChartRow } from './chart-layout';
import type { ChartModel } from './chart-model';
import type { ChartSettings } from './chart-settings';

interface ChartLinesProps {
  rows: ChartRow[];
  model: ChartModel;
  settings: ChartSettings;
  layout: ChartLayout;
  hovered: number | null;
}

/**
 * The line chart, for data over time: one line per series through each
 * period, a point on every period that grows when pointed at, the values
 * above the points while there are twelve or fewer (or All is asked for), and
 * a dashed guide down the period the pointer is on.
 *
 * @param props.rows - The periods' geometry.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.layout - The plot area.
 * @param props.hovered - The period the pointer or keyboard is on.
 */
export function ChartLines({ rows, model, settings, layout, hovered }: Readonly<ChartLinesProps>) {
  const yOf = (value: number) => layout.top + layout.plotH * (1 - model.pos(value));
  const showValues = settings.values !== 'off' && (settings.values === 'all' || rows.length <= 12);
  const guide = hovered === null ? null : rows[hovered];

  return (
    <>
      {model.visible.map((series) => (
        <g key={series.key} data-test-chart-line={series.key}>
          <path
            d={rows
              .map((row, index) => `${index ? 'L' : 'M'}${row.center},${yOf(row.item.values[series.key] ?? 0)}`)
              .join(' ')}
            fill="none"
            stroke={series.color}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />

          {rows.map((row) => {
            const value = row.item.values[series.key] ?? 0;
            const isActive = hovered === row.index;

            return (
              <g key={row.index}>
                <circle
                  cx={row.center}
                  cy={yOf(value)}
                  r={isActive ? 6 : 4}
                  fill={isActive ? series.color : '#fff'}
                  stroke={series.color}
                  strokeWidth={2.5}
                  style={{ transition: 'r 120ms ease-out' }}
                />

                {showValues && (
                  <text x={row.center} y={yOf(value) - 10} textAnchor="middle" fontSize={13} fontWeight={600} fill="#171717">
                    {model.fmt(value)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      ))}

      {guide && (
        <line
          x1={guide.center}
          x2={guide.center}
          y1={layout.top}
          y2={layout.top + layout.plotH}
          stroke="#c4c4c4"
          strokeDasharray="3 3"
        />
      )}
    </>
  );
}
