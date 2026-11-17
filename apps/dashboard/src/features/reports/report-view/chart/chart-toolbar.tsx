import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';

import type { ChartType } from './chart-settings';

const TYPES: Array<{ type: ChartType; label: () => string }> = [
  { type: 'stacked', label: () => akMT('reportModule.view.chartStacked') },
  { type: 'grouped', label: () => akMT('reportModule.view.chartGrouped') },
  { type: 'line', label: () => akMT('reportModule.view.chartLine') },
];

/** The small picture of each chart type, as the design draws it. */
function _TypeIcon({ type }: Readonly<{ type: ChartType }>) {
  if (type === 'line') {
    return (
      <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden>
        <path d="M2 13l4-5 4 3 6-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  const bars =
    type === 'stacked'
      ? [[2, 9, 4, 7, 1], [2, 3, 4, 5, 0.55], [7, 6, 4, 10, 1], [7, 2, 4, 3, 0.55], [12, 11, 4, 5, 1], [12, 7, 4, 3, 0.55]]
      : [[2, 8, 3, 8, 1], [5.5, 4, 3, 12, 0.55], [10, 10, 3, 6, 1], [13.5, 6, 3, 10, 0.55]];

  return (
    <svg width={18} height={18} viewBox="0 0 18 18" fill="currentColor" aria-hidden>
      {bars.map(([x, y, width, height, opacity]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} opacity={opacity} />
      ))}
    </svg>
  );
}

interface ChartToolbarProps {
  type: ChartType;
  /** Whether the categories follow each other in time; only then can the chart be a line. */
  ordered: boolean;
  isCustomizeOpen: boolean;
  /** Whether the chart differs from how the report first drew it. */
  isEdited: boolean;
  onTypeChange: (type: ChartType) => void;
  onCustomizeToggle: () => void;
}

/**
 * The chart card's controls: Stacked bar, Grouped bar and Line on the left,
 * Customize on the right. Line is off for categories with no
 * order, such as apps, since a line would suggest a trend; a dot on Customize
 * says the chart has been changed.
 *
 * @param props.type - The type on screen.
 * @param props.ordered - Whether the data runs over time.
 * @param props.isCustomizeOpen - Whether the Customize panel is open.
 * @param props.isEdited - Whether the chart has been changed.
 * @param props.onTypeChange - Receives the chosen type.
 * @param props.onCustomizeToggle - Opens or closes Customize.
 */
export function ChartToolbar(props: Readonly<ChartToolbarProps>) {
  const typeLabel = TYPES.find((entry) => entry.type === props.type)?.label() ?? '';

  return (
    <div className="flex flex-wrap items-center gap-3 p-3.5" data-test-chart-toolbar>
      <div
        role="group"
        aria-label={akMT('reportModule.view.chartType')}
        className="flex items-center gap-0.5 rounded-sm bg-neutral-100 p-0.5"
      >
        {TYPES.map(({ type, label }) => {
          const isActive = props.type === type;
          const isDisabled = type === 'line' && !props.ordered;

          return (
            <AkTooltip
              key={type}
              title={akMT('reportModule.view.lineNeedsOrder')}
              disabled={!isDisabled}
              align="end"
              side="bottom"
              delayDuration={300}
              className="w-60 text-center leading-snug"
            >
              <div
                className={cn(
                  `
                    flex items-center rounded-sm transition-[background-color,box-shadow]
                    duration-200
                  `,
                  isActive && 'bg-background shadow-[0_1px_3px_rgba(0,0,0,0.16)]'
                )}
              >
                <button
                  type="button"
                  aria-pressed={isActive}
                  disabled={isDisabled}
                  className={cn(
                    `
                      flex h-7 cursor-pointer items-center justify-center gap-1.75 rounded-sm px-3.5
                      text-base whitespace-nowrap transition-colors duration-200
                      focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                      disabled:cursor-not-allowed disabled:text-neutral-400
                    `,
                    isActive ? 'font-semibold text-foreground' : 'text-neutral-700 hover:text-foreground'
                  )}
                  onClick={() => props.onTypeChange(type)}
                  data-test-chart-type={type}
                >
                  <span className={cn('flex', isActive && 'text-primary')}>
                    <_TypeIcon type={type} />
                  </span>

                  {label()}
                </button>
              </div>
            </AkTooltip>
          );
        })}
      </div>

      <span aria-hidden="true" className="flex-1" />

      <button
        type="button"
        aria-pressed={props.isCustomizeOpen}
        aria-label={akMT('reportModule.view.customizeChart', { type: typeLabel.toLowerCase() })}
        className={cn(
          `
            relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border px-3
            text-md whitespace-nowrap text-foreground transition-colors duration-200
            focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
          `,
          props.isCustomizeOpen
            ? 'border-primary bg-primary/10'
            : 'border-border-strong bg-background hover:bg-neutral-100'
        )}
        onClick={props.onCustomizeToggle}
        data-test-chart-customize
      >
        <AkIcon name="lucide:sliders-horizontal" className="size-3.5 text-neutral-700" aria-hidden />

        {akMT('reportModule.view.customize')}

        {props.isEdited && (
          <span
            role="img"
            aria-label={akMT('reportModule.view.customised')}
            className="size-1.75 rounded-full bg-primary"
            data-test-chart-edited
          />
        )}
      </button>
    </div>
  );
}
