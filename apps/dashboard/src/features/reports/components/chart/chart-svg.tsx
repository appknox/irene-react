import { akMT } from '@irene/translations/intl';

import { useChartHover } from '@/features/reports/hooks/chart/use-chart-hover';
import { useElementWidth } from '@/features/reports/hooks/chart/use-element-width';
import { buildChartLayout, buildChartRows } from '@/features/reports/utils/chart/chart-layout';
import { ANIMATIONS } from '@/features/reports/utils/chart/chart-styles';
import type { ChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { ChartGrid, ChartTitles } from './chart-axes';
import { ChartCategory } from './chart-category';
import { ChartCombo } from './chart-combo';
import { ChartHeatmap } from './chart-heatmap';
import { ChartLines } from './chart-lines';
import { ChartRadial } from './chart-radial';
import { ChartTooltip } from './chart-tooltip';

interface ChartSvgProps {
  model: ChartModel;
  settings: ChartSettings;
  /** A fixed height to fit into, with no scrolling; the chat card's. */
  height?: number;
}

/**
 * The chart itself, drawn to the width it has: gridlines and axes, one
 * focusable group per category, the lines for data over time, the axis titles
 * and the tooltip. A long list of lying bars scrolls inside 520px. A pie, a
 * donut, a heatmap and a bar-and-line chart (two panels) are drawn by their
 * own components.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.height - A fixed height to fit into, with no scrolling.
 */
export function ChartSvg(props: Readonly<ChartSvgProps>) {
  if (props.model.combo) {
    return <ChartCombo {...props} />;
  }

  if (props.model.radial) {
    return <ChartRadial {...props} />;
  }

  if (props.model.heat) {
    return <ChartHeatmap {...props} />;
  }

  return <ChartCartesian {...props} />;
}

/** The charts with axes: bars, lines and areas. */
function ChartCartesian({ model, settings, height }: Readonly<ChartSvgProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const { hover, onHover, onLeave } = useChartHover(ref);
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

          {model.lines && (
            <ChartLines
              rows={rows}
              model={model}
              settings={settings}
              layout={layout}
              hovered={hover?.index ?? null}
            />
          )}

          {rows.map((row) => (
            <ChartCategory
              key={row.index}
              row={row}
              model={model}
              settings={settings}
              layout={layout}
              hovered={hover?.index ?? null}
              replayKey={replayKey}
              onHover={onHover}
              onLeave={onLeave}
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
