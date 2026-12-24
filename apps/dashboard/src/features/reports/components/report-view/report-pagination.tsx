import { Fragment, type ComponentProps } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import { REPORT_PAGE_SIZES } from '@/features/reports/schemas/report-page';

interface ReportPaginationProps {
  count: number;
  limit: number;
  offset: number;
  /** How many rows this page holds. */
  shown: number;
  onPage: (page: { limit: number; offset: number }) => void;
}

/**
 * The grey band the pagination sits on, shared with the loading skeleton so the
 * placeholder takes the same room as the bar it stands in for.
 *
 * @param props.children - The two groups: page size and range, then Previous and Next.
 */
export function PaginationBand(props: Readonly<ComponentProps<'div'>>) {
  return (
    <div
      className="
        mt-2.5 flex h-11.25 items-center justify-between rounded-sm bg-neutral-100 px-3.75 py-2
        text-base text-foreground
      "
      {...props}
    />
  );
}

/** The thin upright line between the footer's groups. */
function _Divider() {
  return <span aria-hidden="true" className="h-full min-h-8 w-px bg-divider-strong" />;
}

/**
 * The bar under the table, as the app draws pagination everywhere:
 * Records per page and the range on the left, Previous and
 * Next on the right, on a grey band.
 *
 * @param props.count - How many rows match.
 * @param props.limit - The page size.
 * @param props.offset - The first row of this page.
 * @param props.shown - How many rows this page holds.
 * @param props.onPage - Moves to another page or page size.
 */
export function ReportPagination({
  count,
  limit,
  offset,
  shown,
  onPage,
}: Readonly<ReportPaginationProps>) {
  const lastRow = Math.min(offset + shown, count);

  return (
    <PaginationBand data-test-report-pagination>
      <div className="flex h-full items-center gap-3">
        <span className="font-semibold">{akMT('recordPerPage')}</span>

        <AkSelect
          value={String(limit)}
          onValueChange={(value) => onPage({ limit: Number(value), offset: 0 })}
        >
          <AkSelectTrigger
            aria-label={akMT('recordPerPage')}
            size="sm"
            className="w-auto min-w-16 gap-1 bg-background pl-2.5 data-[size=sm]:h-7.5"
          >
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent position="popper" side="top">
            {REPORT_PAGE_SIZES.map((size) => (
              <AkSelectItem key={size} value={String(size)}>
                {size}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>

        {count > 0 && (
          <Fragment>
            <_Divider />

            <span className="tabular-nums" data-test-report-page-range>
              {akMT('reportModule.savedReports.pageRange', {
                from: offset + 1,
                to: lastRow,
                count,
              })}
            </span>
          </Fragment>
        )}
      </div>

      <div className="flex h-full items-center gap-3">
        <_Divider />

        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          className="h-7.5 bg-background pr-3 pl-0.5"
          leftIcon={<AkIcon name="material-symbols:arrow-left" className="size-4.5" />}
          aria-label={akMT('reportModule.savedReports.previousPage')}
          disabled={offset === 0}
          onClick={() => onPage({ limit, offset: Math.max(offset - limit, 0) })}
          data-test-report-previous-page
        >
          {akMT('previous')}
        </AkButton>

        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          className="h-7.5 bg-background pr-0.5 pl-3"
          rightIcon={<AkIcon name="material-symbols:arrow-right" className="size-4.5" />}
          aria-label={akMT('reportModule.savedReports.nextPage')}
          disabled={lastRow >= count}
          onClick={() => onPage({ limit, offset: offset + limit })}
          data-test-report-next-page
        >
          {akMT('next')}
        </AkButton>
      </div>
    </PaginationBand>
  );
}
