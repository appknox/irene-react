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
 * The line chart, for data over time, or the line of a bar-and-line chart on
 * its right-hand axis: one line per series through each period, a point on every period that grows when pointed at, the values
 * above the points while there are twelve or fewer (or All is asked for), and
 * a dashed guide down the period the pointer is on. An area also fills under
 * each line, stacked when there are several series.
 *
 * @param props.rows - The periods' geometry.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.layout - The plot area.
 * @param props.hovered - The period the pointer or keyboard is on.
 */
export function ChartLines({ rows, model, settings, layout, hovered }: Readonly<ChartLinesProps>) {
  const drawn = model.combo ? (model.comboLine ? [model.comboLine] : []) : model.visible;
  const posOf = model.combo && model.rightAxis ? model.rightAxis.pos : model.pos;
  const yOf = (value: number) => layout.top + layout.plotH * (1 - posOf(value));
  const showValues = settings.values !== 'off' && (settings.values === 'all' || rows.length <= 12);
  const guide = hovered === null ? null : rows[hovered];
  const isArea = model.type === 'area';

  /* Where a series' line runs at a period: its own value, or on top of the series under it for a stacked area. */
  const valueAt = (row: ChartRow, index: number) => {
    const own = (key: string) => {
      const value = row.item.values[key] ?? 0;

      return model.percent ? (value / (row.item.total || 1)) * 100 : value;
    };

    if (!model.stacked) {
      return { from: 0, to: own(drawn[index]?.key ?? '') };
    }

    const below = drawn.slice(0, index).reduce((sum, entry) => sum + own(entry.key), 0);

    return { from: below, to: below + own(drawn[index]?.key ?? '') };
  };

  return (
    <>
      {drawn.map((series, index) => {
        const ends = rows.map((row) => valueAt(row, index));

        const top = rows.map(
          (row, at) => `${at ? 'L' : 'M'}${row.center},${yOf(ends[at]?.to ?? 0)}`
        );

        const back = rows.map((row, at) => `L${row.center},${yOf(ends[at]?.from ?? 0)}`).reverse();

        return (
          <g key={series.key} data-test-chart-line={series.key}>
            {isArea && rows.length > 0 && (
              <path
                d={`${top.join(' ')} ${back.join(' ')} Z`}
                fill={series.color}
                fillOpacity={model.stacked ? 0.45 : 0.2}
                data-test-chart-area={series.key}
              />
            )}

            <path
              d={top.join(' ')}
              fill="none"
              stroke={series.color}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />

            {rows.map((row, at) => {
              const value = row.item.values[series.key] ?? 0;
              const isActive = hovered === row.index;
              const y = yOf(ends[at]?.to ?? 0);

              return (
                <g key={row.index}>
                  <circle
                    cx={row.center}
                    cy={y}
                    r={isActive ? 6 : 4}
                    fill={isActive ? series.color : '#fff'}
                    stroke={series.color}
                    strokeWidth={2.5}
                    style={{ transition: 'r 120ms ease-out' }}
                  />

                  {showValues && (
                    <text
                      x={row.center}
                      y={y - 10}
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight={600}
                      fill="#171717"
                    >
                      {model.fmt(value)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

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
