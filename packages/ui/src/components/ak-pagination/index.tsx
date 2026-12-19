import { Fragment, useId, useMemo, type ComponentProps, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { getAkPaginationState, type AkPaginationPage } from './helpers';

type AkPaginationProps = Omit<ComponentProps<'nav'>, 'onChange'> & {
  totalItems: number;
  limit: number;
  offset: number;
  itemPerPageOptions?: readonly number[];
  onPageChange: (page: AkPaginationPage) => void;
  onItemPerPageChange: (page: AkPaginationPage) => void;
  tableItemLabel?: string;
  perPageLabel?: ReactNode;
  variant?: 'default' | 'compact';
};

/**
 * The bar under a paginated list. It holds no state: the list keeps its limit and
 * offset wherever it likes and the bar reports the page asked for.
 *
 * @param props.totalItems - Rows across every page; the range is hidden while it is zero.
 * @param props.onItemPerPageChange - Called with the new page size and an offset of 0.
 * @param props.tableItemLabel - What the rows are, after the count: "1-10 of 25 apps".
 * @param props.variant - `compact` drops the button labels and keeps the arrows.
 */
function AkPagination({
  totalItems,
  limit,
  offset,
  itemPerPageOptions,
  onPageChange,
  onItemPerPageChange,
  tableItemLabel,
  perPageLabel,
  variant = 'default',
  className,
  ...props
}: Readonly<AkPaginationProps>) {
  const state = getAkPaginationState({ totalItems, limit, offset, itemPerPageOptions });
  const isCompact = variant === 'compact';
  const perPageLabelId = useId();

  return (
    <nav
      data-slot="pagination"
      data-variant={variant}
      className={cn(
        `
          mt-2.5 flex h-11.25 w-full items-center justify-between gap-3 rounded-xs bg-neutral-100
          px-3.75 py-2
        `,
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2.5">
        <AkTypography tag="span" fontWeight="medium" id={perPageLabelId}>
          {perPageLabel}
        </AkTypography>

        <AkSelect
          value={String(state.limit)}
          onValueChange={(value) => onItemPerPageChange({ limit: Number(value), offset: 0 })}
        >
          <AkSelectTrigger
            size="sm"
            aria-labelledby={perPageLabelId}
            className="h-7.5 min-w-12.5 bg-background px-2"
          >
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent>
            {state.options.map((option) => (
              <AkSelectItem key={option} value={String(option)}>
                {option}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>

        {totalItems > 0 && (
          <Fragment>
            <span className="h-full min-h-8 w-px bg-divider-strong" aria-hidden />

            <AkTypography tag="span" data-slot="pagination-range">
              {akMT('paginationRange', {
                start: state.startItemIdx,
                end: state.endItemIdx,
                total: totalItems,
                label: tableItemLabel ?? '',
              })}
            </AkTypography>
          </Fragment>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {!isCompact && (
          <span className="mr-2.25 h-full min-h-8 w-px bg-divider-strong" aria-hidden />
        )}

        <PaginationStep
          step="previous"
          label={akMT('previous')}
          compact={isCompact}
          disabled={state.disablePrev}
          onClick={() =>
            onPageChange({ limit: state.limit, offset: Math.max(0, state.offset - state.limit) })
          }
        />

        <PaginationStep
          step="next"
          label={akMT('next')}
          compact={isCompact}
          disabled={state.disableNext}
          onClick={() => onPageChange({ limit: state.limit, offset: state.offset + state.limit })}
        />
      </div>
    </nav>
  );
}

/**
 * One of the two buttons that step a page at a time.
 *
 * Compact carries the arrow alone, so it is a square with the arrow in the
 * middle of it. With a label beside it the padding is uneven instead, drawing
 * the arrow in towards the word.
 *
 * @param props.step - Which way it moves, which sets the arrow and the side it sits on.
 * @param props.label - What it is called, read out when the label is not drawn.
 * @param props.compact - Whether to drop the label and keep the arrow.
 */
function PaginationStep({
  step,
  label,
  compact,
  disabled,
  onClick,
}: Readonly<{
  step: 'previous' | 'next';
  label: string;
  compact: boolean;
  disabled: boolean;
  onClick: () => void;
}>) {
  const goesBack = step === 'previous';

  const arrow = useMemo(
    () => (
      <AkIcon name={goesBack ? 'material-symbols:arrow-left' : 'material-symbols:arrow-right'} />
    ),
    [goesBack]
  );

  return (
    <AkButton
      variant="outlined"
      color="neutral"
      size={compact ? 'icon-sm' : 'default'}
      className={cn(
        'bg-background',
        compact && 'size-7.5',
        !compact && 'h-7.5 min-w-0',
        !compact && (goesBack ? 'pr-3 pl-0.5' : 'pr-0.5 pl-3')
      )}
      disabled={disabled}
      aria-label={compact ? label : undefined}
      leftIcon={goesBack ? arrow : undefined}
      rightIcon={goesBack ? undefined : arrow}
      onClick={onClick}
    >
      {!compact && label}
    </AkButton>
  );
}

export { AkPagination };
export type { AkPaginationPage };
