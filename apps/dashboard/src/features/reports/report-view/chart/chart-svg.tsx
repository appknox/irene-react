import { useId, useState, type FocusEvent, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';

import { ChartGrid, ChartTitles } from './chart-axes';
import { ChartCategory, type ChartHover } from './chart-category';
import { ChartHeatmap } from './chart-heatmap';
import { buildChartLayout, buildChartRows } from './chart-layout';
import { ChartLines } from './chart-lines';
import { ChartRadial } from './chart-radial';
import { ANIMATIONS } from './chart-styles';
import { ChartTooltip } from './chart-tooltip';
import { useElementWidth } from './use-element-width';
import type { ChartModel } from './chart-model';
import type { ChartSettings } from './chart-settings';

interface ChartSvgProps {
  model: ChartModel;
  settings: ChartSettings;
  /** A fixed height to fit into, with no scrolling; the chat card's. */
  height?: number;
}

/**
 * The chart itself, drawn to the width it has: gridlines and axes, striped
 * rows when the bars lie down, one focusable group per category, the lines
 * for data over time, the axis titles and the tooltip. A long list of lying
 * bars scrolls inside 520px. A pie, a donut and a heatmap have no axes and are
 * drawn by their own components.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.height - A fixed height to fit into, with no scrolling.
 */
export function ChartSvg(props: Readonly<ChartSvgProps>) {
  if (props.model.radial) {
    return <ChartRadial {...props} />;
  }

  if (props.model.heat) {
    return <ChartHeatmap {...props} />;
  }

  return <ChartCartesian {...props} />;
}

/** The charts with axes: bars, lines, areas, and bars with a line. */
function ChartCartesian({ model, settings, height }: Readonly<ChartSvgProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<ChartHover | null>(null);
  const clipId = useId().replaceAll(':', '');
  const layout = buildChartLayout(model, settings, width, height);
  const rows = buildChartRows(model, settings, layout);

  const replayKey = [
    model.type,
    settings.sort,
    model.percent,
    model.horizontal,
    model.visible.map((series) => series.key).join(','),
    settings.top,
  ].join('|');

  /* The pointer's place, or the middle of the focused category, inside the chart. */
  const onHover = (event: MouseEvent<SVGRectElement> | FocusEvent<SVGGElement>, index: number) => {
    const box = ref.current?.getBoundingClientRect();

    if (!box) {
      return;
    }

    if ('clientX' in event) {
      setHover({ index, x: event.clientX - box.left, y: event.clientY - box.top });

      return;
    }

    const target = event.currentTarget.getBoundingClientRect();

    setHover({
      index,
      x: target.left - box.left + target.width / 2,
      y: target.top - box.top + target.height / 2,
    });
  };

  const hovered = hover ? rows[hover.index] : undefined;

  return (
    <div
      className={
        !height && model.horizontal && model.items.length > 20
          ? 'max-h-130 overflow-y-auto'
          : undefined
      }
    >
      <div ref={ref} className="relative" data-test-report-chart>
        <style>{ANIMATIONS}</style>

        <svg
          width={layout.W}
          height={layout.H}
          role="group"
          aria-label={akMT('reportModule.view.chartLabel', {
            value: model.valTitle,
            category: model.catTitle,
            series: model.series.map((series) => series.label).join(', '),
          })}
          className="block select-none"
        >
          <ChartGrid model={model} settings={settings} layout={layout} />

          {(model.lines || model.combo) && (
            <ChartLines
              rows={rows}
              model={model}
              settings={settings}
              layout={layout}
              hovered={hover?.index ?? null}
            />
          )}

          {model.horizontal &&
            rows.map(
              (row) =>
                row.index % 2 === 1 && (
                  <rect
                    key={`stripe-${row.index}`}
                    x={0}
                    y={row.center - layout.rowH / 2}
                    width={layout.W}
                    height={layout.rowH}
                    rx={6}
                    fill="#fafafa"
                    pointerEvents="none"
                  />
                )
            )}

          {rows.map((row) => (
            <ChartCategory
              key={row.index}
              row={row}
              model={model}
              settings={settings}
              layout={layout}
              hovered={hover?.index ?? null}
              clipId={clipId}
              replayKey={replayKey}
              onHover={onHover}
              onLeave={() => setHover(null)}
            />
          ))}

          <ChartTitles model={model} layout={layout} />
        </svg>

        {hover && hovered && (
          <ChartTooltip hover={hover} row={hovered} model={model} width={layout.W} />
        )}
      </div>
    </div>
  );
}
