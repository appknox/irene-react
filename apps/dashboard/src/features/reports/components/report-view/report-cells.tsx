import { Fragment, useLayoutEffect, useRef, useState } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

import { formatCellValue } from '@/features/reports/utils/report-data';
import { SORT_STATE, type ReportSort } from '@/features/reports/utils/report-view/table-sort';
import type { ViewColumn } from '@/features/reports/utils/report-view/state';

const DATE_TYPES = new Set(['datetime', 'date']);

/**
 * A cell's text: dates with the month named, everything else as it is.
 * `false` and `0` show as written rather than reading as blank.
 */
const _cellText = (value: unknown, type: string) =>
  DATE_TYPES.has(type) && value
    ? formatDateTime(String(value), 'mediumDate')
    : formatCellValue(value);

/**
 * A report cell's value, cut at six lines with "more details" when it runs longer, so one long finding
 * does not make its row tall; the toggle shows it in full and cuts it again.
 *
 * @param props.value - The value in the row.
 * @param props.type - The column's type, which decides how a date is written.
 */
export function CellText({ value, type }: Readonly<{ value: unknown; type: string }>) {
  const text = _cellText(value, type);
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [cut, setCut] = useState(false);

  /* Measured while cut, so the toggle shows only for a value that does not fit. */
  useLayoutEffect(() => {
    const element = ref.current;

    if (element && !expanded) {
      setCut(element.scrollHeight > element.clientHeight + 1);
    }
  }, [text, expanded]);

  return (
    <Fragment>
      <div
        ref={ref}
        className={cn('whitespace-pre-wrap wrap-break-word', !expanded && 'line-clamp-6')}
      >
        {text}
      </div>

      {(cut || expanded) && (
        <AkButton
          variant="text"
          color="primary"
          noPadding
          className="mt-1 h-fit"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? akMT('lessDetails') : akMT('moreDetails')}
        </AkButton>
      )}
    </Fragment>
  );
}

interface SortHeaderProps {
  column: ViewColumn;
  direction: ReportSort['direction'] | null;
  isWide: boolean;
  onSort: (field: string) => void;
}

/**
 * A report column's header: its label and a button filling the cell that sorts by it, with the
 * sort's arrow, shown on hover and focus until the column is sorted.
 *
 * @param props.column - The column.
 * @param props.direction - How the rows are sorted by it, if they are.
 * @param props.isWide - Whether the table scrolls sideways, which caps the label's width.
 * @param props.onSort - Sorts by the column, in turn ascending, descending and off.
 */
export function SortHeader({ column, direction, isWide, onSort }: Readonly<SortHeaderProps>) {
  return (
    <AkButton
      variant="text"
      color="textPrimary"
      title={akMT('reportModule.view.sortBy', { column: column.label })}
      className={cn(
        `
          group h-auto w-full justify-between gap-2 rounded-none px-4.25 py-2.5 text-left text-base
          leading-4.75 font-semibold
          hover:bg-neutral-200/70 hover:no-underline
          focus-visible:no-underline focus-visible:ring-2 focus-visible:ring-primary
          focus-visible:ring-inset
        `,
        /* The label is cut, not wrapped, so it cannot widen its column past the cells' limit. */
        isWide && 'max-w-90 min-w-50'
      )}
      rightIcon={
        <AkIcon
          name={SORT_STATE[direction ?? 'none'].icon}
          className={cn(
            'size-3.5 shrink-0',
            direction
              ? 'text-foreground'
              : `
                text-neutral-500 opacity-0 transition-opacity
                group-hover:opacity-100
                group-focus-visible:opacity-100
              `
          )}
        />
      }
      onClick={() => onSort(column.field)}
      data-test-report-sort={column.field}
    >
      <span className="truncate">{column.label}</span>
    </AkButton>
  );
}
