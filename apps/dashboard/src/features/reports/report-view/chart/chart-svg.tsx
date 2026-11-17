import { useId, useState, type FocusEvent, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';

import { ChartGrid, ChartTitles } from './chart-axes';
import { ChartCategory, type ChartHover } from './chart-category';
import { buildChartLayout, buildChartRows } from './chart-layout';
import { ChartLines } from './chart-lines';
import type { ChartModel } from './chart-model';
import type { ChartSettings } from './chart-settings';
import { ChartTooltip } from './chart-tooltip';
import { useElementWidth } from './use-element-width';

/** The bars grow and the values fade in, unless the reader asks for less motion. */
const ANIMATIONS = `@keyframes rc-grow-h{from{transform:scaleX(0)}}@keyframes rc-grow-v{from{transform:scaleY(0)}}@keyframes rc-fade{from{opacity:0}}
.rc-h{transform-box:fill-box;transform-origin:0 50%;animation:rc-grow-h 620ms cubic-bezier(.22,1,.36,1) backwards}
.rc-v{transform-box:fill-box;transform-origin:50% 100%;animation:rc-grow-v 620ms cubic-bezier(.22,1,.36,1) backwards}
.rc-fade{animation:rc-fade 300ms ease-out backwards}
@media (prefers-reduced-motion:reduce){.rc-h,.rc-v,.rc-fade{animation:none}}`;

interface ChartSvgProps {
  model: ChartModel;
  settings: ChartSettings;
}

/**
 * The chart itself, drawn to the width it has: gridlines and axes, striped
 * rows when the bars lie down, one focusable group per category, the lines
 * for data over time, the axis titles and the tooltip. A long list of lying
 * bars scrolls inside 520px.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 */
export function ChartSvg({ model, settings }: Readonly<ChartSvgProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<ChartHover | null>(null);
  const clipId = useId().replaceAll(':', '');
  const layout = buildChartLayout(model, settings, width);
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

    setHover({ index, x: target.left - box.left + target.width / 2, y: target.top - box.top + target.height / 2 });
  };

  const hovered = hover ? rows[hover.index] : undefined;

  return (
    <div className={model.horizontal && model.items.length > 20 ? 'max-h-130 overflow-y-auto' : undefined}>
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

          {model.type === 'line' && (
            <ChartLines rows={rows} model={model} settings={settings} layout={layout} hovered={hover?.index ?? null} />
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

        {hover && hovered && <ChartTooltip hover={hover} row={hovered} model={model} width={layout.W} />}
      </div>
    </div>
  );
}
