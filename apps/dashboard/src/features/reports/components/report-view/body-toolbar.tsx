import type { ComponentProps } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

/** Which of the report's two views is on screen. */
export type ReportViewMode = 'table' | 'chart';

/** The strip across the top of the report card saying Luna applied filters of its own. */
export function DefaultFilterBanner() {
  return (
    <div
      className="
        flex min-h-11 items-center gap-3 border-b border-border px-4 py-2 text-base text-foreground
      "
      data-test-report-default-filter
    >
      <AkIcon name="material-symbols:warning" aria-hidden className="size-4 shrink-0" />

      <p className="m-0">{akMT('reportModule.defaultFilter')}</p>
    </div>
  );
}

interface ToolbarChipProps extends ComponentProps<typeof AkButton> {
  icon: IconName;
  label: string;
  count: number;
}

/**
 * One of the light red chips above the table that open Selected Columns or
 * Advanced Filters, with how many are in use.
 *
 * @param props.icon - The icon before the label.
 * @param props.label - What the chip opens.
 * @param props.count - How many columns or conditions are in use.
 */
export function ToolbarChip({
  icon,
  label,
  count,
  className,
  ...props
}: Readonly<ToolbarChipProps>) {
  return (
    <AkButton
      variant="outlined"
      color="primary"
      leftIcon={<AkIcon name={icon} aria-hidden className="size-3 shrink-0 text-primary" />}
      className={cn(
        `
          h-7 gap-2 rounded-sm border-[0.5px] border-primary/10 bg-primary/10 px-2.25 text-md
          font-normal text-foreground
          hover:bg-primary/16
          focus-visible:ring-2 focus-visible:ring-primary
          data-[state=open]:bg-primary/20
        `,
        className
      )}
      {...props}
    >
      {label} · {count}
    </AkButton>
  );
}

interface ViewToggleProps {
  value: ReportViewMode;
  onChange: (value: ReportViewMode) => void;
}

const VIEW_OPTIONS: Array<{ value: ReportViewMode; icon: IconName; label: () => string }> = [
  { value: 'table', icon: 'lucide:table', label: () => akMT('reportModule.view.tableView') },
  { value: 'chart', icon: 'lucide:chart-column', label: () => akMT('reportModule.view.chartView') },
];

/**
 * The Table and Chart switch, on the right of the toolbar in both views. Which
 * view is open is not part of the saved view.
 *
 * @param props.value - The view on screen.
 * @param props.onChange - Switches to the other view.
 */
export function ViewToggle({ value, onChange }: Readonly<ViewToggleProps>) {
  return (
    <div
      role="group"
      aria-label={akMT('reportModule.view.viewMode')}
      className="inline-flex h-7.5 shrink-0 items-center gap-0.5 rounded-sm bg-neutral-100 p-0.5"
      data-test-report-view-toggle
    >
      {VIEW_OPTIONS.map((option) => {
        const isActive = option.value === value;

        return (
          <AkButton
            key={option.value}
            variant="text"
            color="textPrimary"
            size="sm"
            aria-pressed={isActive}
            leftIcon={
              <AkIcon
                name={option.icon}
                aria-hidden
                className={cn('size-3.5', isActive ? 'text-primary' : 'text-foreground-muted')}
              />
            }
            className={cn(
              `
                h-6.5 gap-1.5 rounded-sm px-2.5 text-md font-normal transition-colors
                hover:no-underline
                focus-visible:no-underline focus-visible:ring-2 focus-visible:ring-primary
              `,
              isActive
                ? 'bg-background font-semibold text-foreground shadow-20 ring-1 ring-border'
                : 'text-neutral-700 hover:text-foreground'
            )}
            onClick={() => onChange(option.value)}
            data-test-report-view={option.value}
          >
            {option.label()}
          </AkButton>
        );
      })}
    </div>
  );
}
