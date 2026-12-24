import type { FocusEvent, MouseEvent } from 'react';

import {
  barPath,
  labelStep,
  rowStart,
  type ChartLayout,
  type ChartPart,
  type ChartRow,
} from '@/features/reports/utils/chart/chart-layout';

import { middleEllipsis, type ChartModel } from '@/features/reports/utils/chart/chart-model';
import { CATEGORY_CHAR_WIDTH, CATEGORY_TEXT } from '@/features/reports/utils/chart/chart-styles';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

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
  /** Changes when the bars should grow again: a new type, sort, series or top. */
  replayKey: string;
  onHover: (event: MouseEvent<SVGRectElement> | FocusEvent<SVGGElement>, index: number) => void;
  onLeave: () => void;
}

/** The platform's colour, from the same tokens the rest of the product marks it with. */
const PLATFORM_COLOR = { android: 'var(--color-android)', ios: 'var(--color-ios)' } as const;

/** A ranking's left side: the rank (unless Customize turned it off), the platform dot when the report has one, and the name. */
function _RankedLabel({
  row,
  layout,
  ranks,
}: Readonly<Pick<ChartCategoryProps, 'row' | 'layout'> & { ranks: boolean }>) {
  const { item, center } = row;
  const platform = item.platform;

  /* The dot says the platform, so its name is dropped from the text after the app. */
  const sub = item.sub
    .split(' · ')
    .filter((part) => part && part.toLowerCase() !== platform)
    .join(' · ');

  const room =
    Math.floor((layout.left - 52 + (ranks ? 0 : 30)) / CATEGORY_CHAR_WIDTH) -
    (sub ? sub.length + 3 : 0);

  /* Without the rank, the dot and the name move into its place. */
  const shift = ranks ? 0 : 30;

  return (
    <g pointerEvents="none" data-test-chart-rank={ranks ? row.index + 1 : undefined}>
      {ranks && (
        <text
          x={0}
          y={center + 4.5}
          fontSize={12}
          fontWeight={600}
          fill="var(--color-foreground-muted)"
        >
          {row.index + 1}
        </text>
      )}

      {platform && <circle cx={34 - shift} cy={center} r={3.5} fill={PLATFORM_COLOR[platform]} />}

      <text x={44 - shift} y={center + 4.5} {...CATEGORY_TEXT}>
        {middleEllipsis(item.label, Math.max(5, room))}
        {sub && <tspan fill="var(--color-foreground-muted)"> · {sub}</tspan>}
      </text>
    </g>
  );
}

/** The category's name under or beside its bar, cut in the middle when long, with its platform after it. */
function _CategoryLabel({
  row,
  model,
  layout,
  room,
  ranks,
}: Readonly<
  Pick<ChartCategoryProps, 'row' | 'model' | 'layout'> & { room: number; ranks: boolean }
>) {
  const { item, center } = row;

  if (model.ranking) {
    return <_RankedLabel row={row} layout={layout} ranks={ranks} />;
  }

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
        {item.sub && <tspan fill="var(--color-foreground-muted)"> · {item.sub}</tspan>}
      </text>
    );
  }

  return (
    <text
      x={center}
      y={layout.top + layout.plotH + 20}
      textAnchor="middle"
      {...CATEGORY_TEXT}
      pointerEvents="none"
    >
      {/* A little narrower than the bands it spans, so neighbouring names never touch. */}
      {middleEllipsis(item.label, Math.max(5, Math.floor((room - 12) / CATEGORY_CHAR_WIDTH)))}

      {item.sub && (
        <tspan x={center} dy={18} fill="var(--color-foreground-muted)">
          {item.sub}
        </tspan>
      )}
    </text>
  );
}

/** One bar or segment: rounded at its data end when it is the last of its stack, square otherwise. */
function _Bar({ part, horizontal }: Readonly<{ part: ChartPart; horizontal: boolean }>) {
  if (part.w <= 0 || part.h <= 0) {
    return null;
  }

  return part.round ? (
    <path d={barPath(part, horizontal)} fill={part.color} />
  ) : (
    <rect x={part.x} y={part.y} width={part.w} height={part.h} fill={part.color} />
  );
}

export function ChartCategory(props: Readonly<ChartCategoryProps>) {
  const { row, model, settings, layout, hovered } = props;
  const isLine = model.lines;
  const isActive = hovered === row.index;
  const start = rowStart(model, layout, row.index);
  const band = layout.plotW / Math.max(model.items.length, 1);
  const labelEvery = model.horizontal ? 1 : labelStep(model.items, band);

  return (
    <g
      tabIndex={0}
      role="img"
      aria-label={row.label}
      onFocus={(event) => props.onHover(event, row.index)}
      onBlur={props.onLeave}
      style={{
        opacity: hovered !== null && !isLine && !isActive ? 0.55 : 1,
        transition: 'opacity 150ms ease-out',
      }}
      className="outline-none [&:focus-visible>rect.hit]:stroke-neutral-950"
      data-test-chart-category={row.item.label}
    >
      {model.ranking && (
        <rect
          x={layout.left}
          y={row.center - 9}
          width={layout.plotW}
          height={18}
          rx={4}
          fill="var(--color-neutral-100)"
          pointerEvents="none"
        />
      )}

      <rect
        className="hit"
        x={model.horizontal ? 0 : start}
        y={model.horizontal ? start : layout.top}
        width={model.horizontal ? layout.W : band}
        height={model.horizontal ? layout.rowH : layout.plotH}
        fill={isActive && !isLine && !model.ranking ? 'var(--color-neutral-50)' : 'transparent'}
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
        pointerEvents="none"
      >
        {row.parts.map((part) => (
          <_Bar key={part.key} part={part} horizontal={model.horizontal} />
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
                fontSize={12}
                fontWeight={600}
                fill={part.dark ? 'var(--color-foreground)' : 'var(--color-white)'}
              >
                {part.text}
              </text>
            )}

            {part.outside && (
              <text
                x={model.horizontal ? part.x + part.w + 6 : part.x + part.w / 2}
                y={model.horizontal ? part.y + part.h - 3 : part.y - 5}
                textAnchor={model.horizontal ? 'start' : 'middle'}
                fontSize={12}
                fontWeight={600}
                fill="var(--color-foreground)"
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
          fontSize={12.5}
          fontWeight={600}
          fill="var(--color-foreground)"
          pointerEvents="none"
        >
          {model.fmt(row.item.total)}
        </text>
      )}

      {settings.showXLabels && row.index % labelEvery === 0 && (
        <_CategoryLabel
          row={row}
          model={model}
          layout={layout}
          room={band * labelEvery}
          ranks={settings.ranks}
        />
      )}
    </g>
  );
}
