import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

import type { ChartType } from './chart-settings';
import type { ChartTypeOption } from './chart-types';

/** The small picture of each chart type, as the design draws it. */
function _TypeIcon({ type }: Readonly<{ type: ChartType }>) {
  if (type === 'line') {
    return (
      <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden>
        <path
          d="M2 13l4-5 4 3 6-7"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const bars =
    type === 'stacked'
      ? [
          [2, 9, 4, 7, 1],
          [2, 3, 4, 5, 0.55],
          [7, 6, 4, 10, 1],
          [7, 2, 4, 3, 0.55],
          [12, 11, 4, 5, 1],
          [12, 7, 4, 3, 0.55],
        ]
      : [
          [2, 8, 3, 8, 1],
          [5.5, 4, 3, 12, 0.55],
          [10, 10, 3, 6, 1],
          [13.5, 6, 3, 10, 0.55],
        ];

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
  /** The types this chart can be switched between, from its shape. */
  options: ChartTypeOption[];
  /** The name of the type on screen, for Customize. */
  typeLabel: string;
  isCustomizeOpen: boolean;
  /** Whether the chart differs from how the report first drew it. */
  isEdited: boolean;
  onTypeChange: (type: ChartType) => void;
  onCustomizeToggle: () => void;
}

/**
 * The chart card's controls: the types the chart can be switched between on the
 * left (none when there is only one), Customize on the right. A dot on Customize
 * says the chart has been changed.
 *
 * @param props.type - The type on screen.
 * @param props.options - The types on offer.
 * @param props.typeLabel - The name of the type on screen.
 * @param props.isCustomizeOpen - Whether the Customize panel is open.
 * @param props.isEdited - Whether the chart has been changed.
 * @param props.onTypeChange - Receives the chosen type.
 * @param props.onCustomizeToggle - Opens or closes Customize.
 */
export function ChartToolbar(props: Readonly<ChartToolbarProps>) {
  const { typeLabel } = props;

  return (
    <div className="flex flex-wrap items-center gap-3 p-3.5" data-test-chart-toolbar>
      {props.options.length > 1 && (
        <div
          role="group"
          aria-label={akMT('reportModule.view.chartType')}
          className="flex items-center gap-0.5 rounded-sm bg-neutral-100 p-0.5"
        >
          {props.options.map(({ type, label }) => {
            const isActive = props.type === type;

            return (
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
                  className={cn(
                    `
                      flex h-7 cursor-pointer items-center justify-center gap-1.75 rounded-sm px-3.5
                      text-base whitespace-nowrap transition-colors duration-200
                      focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                      disabled:cursor-not-allowed disabled:text-neutral-400
                    `,
                    isActive
                      ? 'font-semibold text-foreground'
                      : 'text-neutral-700 hover:text-foreground'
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
            );
          })}
        </div>
      )}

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
        <AkIcon
          name="lucide:sliders-horizontal"
          className="size-3.5 text-neutral-700"
          aria-hidden
        />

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
