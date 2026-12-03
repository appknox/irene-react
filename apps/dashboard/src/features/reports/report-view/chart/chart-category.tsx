import type { FocusEvent, MouseEvent } from 'react';

import { rowStart, type ChartLayout, type ChartRow } from './chart-layout';
import { middleEllipsis, type ChartModel } from './chart-model';
import { CATEGORY_CHAR_WIDTH, CATEGORY_TEXT } from './chart-styles';
import type { ChartSettings } from './chart-settings';

/** A category the pointer or keyboard is on, and where its tooltip goes. */
export interface ChartHover {
  index: number;
  x: number;
  y: number;
}

/** Bars grow one category after another, 28ms apart, the last starting by 420ms. */
const _delay = (index: number) => Math.min(index * 28, 420);

interface ChartCategoryProps {
  row: ChartRow;
  model: ChartModel;
  settings: ChartSettings;
  layout: ChartLayout;
  /** The category the pointer or keyboard is on, if any. */
  hovered: number | null;
  clipId: string;
  /** Changes when the bars should grow again: a new type, sort, series or top. */
  replayKey: string;
  onHover: (event: MouseEvent<SVGRectElement> | FocusEvent<SVGGElement>, index: number) => void;
  onLeave: () => void;
}

/** The category's name under or beside its bar, cut in the middle when long, with its platform after it. */
function _CategoryLabel({
  row,
  model,
  layout,
}: Readonly<Pick<ChartCategoryProps, 'row' | 'model' | 'layout'>>) {
  const { item, center } = row;

  if (model.horizontal) {
    return (
      <text
        x={layout.left - 12}
        y={center + 5}
        textAnchor="end"
        {...CATEGORY_TEXT}
        pointerEvents="none"
      >
        {/* The name and its " · platform" stay inside the label column. */}
        {middleEllipsis(
          item.label,
          Math.max(
            5,
            Math.floor((layout.left - 16) / CATEGORY_CHAR_WIDTH) -
              (item.sub ? item.sub.length + 3 : 0)
          )
        )}
        {item.sub && <tspan fill="#7b7b7b"> · {item.sub}</tspan>}
      </text>
    );
  }

  const band = layout.plotW / Math.max(model.items.length, 1);

  return (
    <text
      x={center}
      y={layout.top + layout.plotH + 20}
      textAnchor="middle"
      {...CATEGORY_TEXT}
      pointerEvents="none"
    >
      {/* A little narrower than the band, so neighbouring names never touch. */}
      {middleEllipsis(item.label, Math.max(5, Math.floor((band - 12) / CATEGORY_CHAR_WIDTH)))}

      {item.sub && (
        <tspan x={center} dy={18} fill="#7b7b7b">
          {item.sub}
        </tspan>
      )}
    </text>
  );
}

/**
 * One category of the chart: a focusable group with its hover band, its bars
 * (a stacked bar clipped to a rounded end, or grouped bars), the values on
 * them, its total and its name. Pointing at it or focusing it dims the others
 * and opens the tooltip.
 *
 * @param props.row - The category's geometry.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.layout - The plot area.
 * @param props.hovered - The category the pointer or keyboard is on.
 * @param props.clipId - A unique id for the bar's clip.
 * @param props.replayKey - Changes when the bars should grow again.
 * @param props.onHover - The pointer moved over, or focus reached, the category.
 * @param props.onLeave - The pointer or focus left it.
 */
export function ChartCategory(props: Readonly<ChartCategoryProps>) {
  const { row, model, settings, layout, hovered, clipId } = props;
  const isLine = model.lines;
  const isActive = hovered === row.index;
  const start = rowStart(model, layout, row.index);
  const band = layout.plotW / Math.max(model.items.length, 1);
  const labelEvery = model.horizontal ? 1 : Math.max(1, Math.ceil(64 / Math.max(band, 1)));

  return (
    <g
      tabIndex={0}
      role="img"
      aria-label={row.label}
      onFocus={(event) => props.onHover(event, row.index)}
      onBlur={props.onLeave}
      style={{
        opacity: hovered !== null && !isLine && !isActive ? 0.4 : 1,
        transition: 'opacity 150ms ease-out',
      }}
      className="outline-none [&:focus-visible>rect.hit]:stroke-neutral-950"
      data-test-chart-category={row.item.label}
    >
      {row.clip && (
        <clipPath id={`${clipId}-${row.index}`}>
          <rect
            x={row.clip.x}
            y={row.clip.y}
            width={Math.max(row.clip.w, 0)}
            height={Math.max(row.clip.h, 0)}
            rx={6}
          />
        </clipPath>
      )}

      <rect
        className="hit"
        x={model.horizontal ? 0 : start}
        y={model.horizontal ? start : layout.top}
        width={model.horizontal ? layout.W : band}
        height={model.horizontal ? layout.rowH : layout.plotH}
        fill={isActive && !isLine ? '#f1f1f1' : 'transparent'}
        rx={6}
        stroke="transparent"
        strokeWidth={1.5}
        onMouseMove={(event) => props.onHover(event, row.index)}
        onMouseLeave={props.onLeave}
      />

      <g
        key={`bars-${props.replayKey}`}
        className={model.horizontal ? 'rc-h' : 'rc-v'}
        style={{ animationDelay: `${_delay(row.index)}ms` }}
        clipPath={row.clip ? `url(#${clipId}-${row.index})` : undefined}
        pointerEvents="none"
      >
        {row.parts.map((part) => (
          <rect
            key={part.key}
            x={part.x}
            y={part.y}
            width={Math.max(part.w, 0)}
            height={Math.max(part.h, 0)}
            fill={part.color}
            stroke="#fff"
            strokeWidth={model.stacked ? 2 : 0}
            rx={model.stacked ? 0 : 3}
          />
        ))}
      </g>

      <g
        key={`values-${props.replayKey}`}
        className="rc-fade"
        style={{ animationDelay: `${320 + _delay(row.index)}ms` }}
        pointerEvents="none"
      >
        {row.parts.map((part) => (
          <g key={part.key}>
            {part.text && (
              <text
                x={part.x + part.w / 2}
                y={part.y + part.h / 2 + 4.5}
                textAnchor="middle"
                fontSize={13}
                fontWeight={600}
                fill={part.dark ? '#171717' : '#fff'}
              >
                {part.text}
              </text>
            )}

            {part.outside && (
              <text
                x={model.horizontal ? part.x + part.w + 6 : part.x + part.w / 2}
                y={model.horizontal ? part.y + part.h - 2 : part.y - 5}
                textAnchor={model.horizontal ? 'start' : 'middle'}
                fontSize={13}
                fontWeight={600}
                fill="#171717"
              >
                {part.outside}
              </text>
            )}
          </g>
        ))}
      </g>

      {row.end && (
        <text
          x={row.end.x}
          y={row.end.y}
          textAnchor={model.horizontal ? 'start' : 'middle'}
          fontSize={14}
          fontWeight={700}
          fill="#171717"
          pointerEvents="none"
        >
          {model.fmt(row.item.total)}
        </text>
      )}

      {settings.showXLabels && row.index % labelEvery === 0 && (
        <_CategoryLabel row={row} model={model} layout={layout} />
      )}
    </g>
  );
}
