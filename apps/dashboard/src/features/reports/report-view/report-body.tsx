import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import NoApisCaptured from '@irene/ui/svgs/no-apis-captured.svg?react';
import type { ApiReportPreview } from '@irene/api/services/report';

import { DefaultFilterBanner, ViewToggle, type ReportViewMode } from './body-toolbar';
import { ChartView } from './chart/chart-view';
import { ColumnsPopover } from './columns-popover';
import { FiltersPopover } from './filters-popover';
import { ReportTable } from './report-table';
import { nextSort, type ReportSort } from './table-sort';
import type { FilterCondition, SavedCharts, ViewColumn } from './state';

interface ReportBodyProps {
  preview: ApiReportPreview | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: string | null;
  columns: ViewColumn[];
  columnsChanged: boolean;
  filters: FilterCondition[];
  page: { limit: number; offset: number };
  charts: SavedCharts;
  onChartChange: (id: string, settings: SavedCharts[string] | null) => void;
  onColumnsChange: (columns: ViewColumn[]) => void;
  onColumnsReset: () => void;
  onFiltersApply: (filters: FilterCondition[]) => void;
  onPage: (page: { limit: number; offset: number }) => void;
}

/** A message standing in for the report: it could not be read. */
export function ReportMessage({ title, body }: Readonly<{ title: string; body: string }>) {
  return (
    <div
      className="flex flex-col items-center gap-2 px-6 py-16 text-center"
      data-test-report-message
    >
      <NoApisCaptured className="h-32 w-auto" aria-hidden />

      <AkTypography variant="h6" tag="h2">
        {title}
      </AkTypography>

      <AkTypography color="textSecondary" className="max-w-100">
        {body}
      </AkTypography>
    </div>
  );
}

/**
 * The report's data, as the design lays it out. One card holds the
 * default-filter notice, Selected Columns and Advanced Filters, and, for a
 * report with charts, the Table and Chart switch; the table view adds the
 * table to that card, and the chart view puts each chart in its own card under
 * it. Table opens first.
 *
 * @param props.preview - The page Luna sent, once it has.
 * @param props.isLoading - Whether the first page is still loading.
 * @param props.isFetching - Whether a page is being read, for the table's loading rows.
 * @param props.error - Why the page could not be read, if it could not.
 * @param props.columns - The view's columns.
 * @param props.columnsChanged - Whether the columns differ from the report's own.
 * @param props.filters - The applied conditions.
 * @param props.page - The page size and first row.
 * @param props.charts - The Customize settings the view keeps, by chart id.
 * @param props.onChartChange - Receives one chart's changed settings, or null once it is as the report drew it.
 * @param props.onColumnsChange - Receives new columns.
 * @param props.onColumnsReset - Goes back to the report's own columns.
 * @param props.onFiltersApply - Receives the conditions to apply.
 * @param props.onPage - Moves to another page.
 */
export function ReportBody(props: Readonly<ReportBodyProps>) {
  const { preview, isLoading, error, columns, filters, page } = props;
  const [mode, setMode] = useState<ReportViewMode>('table');
  const [sort, setSort] = useState<ReportSort | null>(null);
  /* Kept here, so Customize is open again on coming back to the chart. */
  const [customizeOpenId, setCustomizeOpenId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div
        className="mx-auto flex w-full max-w-336 flex-col gap-3 px-8 pt-6 pb-10"
        data-test-report-loading
      >
        <AkSkeleton height="36px" width="320px" />

        <AkSkeleton height="320px" />
      </div>
    );
  }

  if (error || !preview) {
    return (
      <ReportMessage
        title={akMT('reportModule.failedToPreview')}
        body={error ?? akMT('pleaseTryAgain')}
      />
    );
  }

  const fields = preview.filter_details.flatMap((section) => section.fields);
  const hasDefaultFilters = preview.filter_details.some((section) => section.has_filters);
  const charts = preview.charts.filter((chart) => chart.data.length > 0);
  const hasChart = charts.length > 0;

  return (
    <div className="mx-auto w-full max-w-336 px-8 pt-6 pb-10">
      <section className="rounded-sm border border-border bg-background" data-test-report-body>
        {hasDefaultFilters && <DefaultFilterBanner />}

        <div className="flex flex-wrap items-center gap-3 p-3.5">
          <ColumnsPopover
            columns={columns}
            isChanged={props.columnsChanged}
            onChange={props.onColumnsChange}
            onReset={props.onColumnsReset}
          />

          <FiltersPopover
            fields={fields}
            filters={filters}
            rowCount={preview.pagination.count}
            onApply={props.onFiltersApply}
          />

          <span aria-hidden="true" className="flex-1" />

          {hasChart && <ViewToggle value={mode} onChange={setMode} />}
        </div>

        {mode === 'table' && (
          <div className="px-3.5 pb-3.5">
            <ReportTable
              title={preview.title}
              columns={columns}
              rows={preview.data}
              count={preview.pagination.count}
              limit={page.limit}
              offset={page.offset}
              isLoading={props.isFetching}
              isFiltered={filters.length > 0}
              sort={sort}
              onSort={(field) => setSort(nextSort(sort, field))}
              onClearFilters={() => props.onFiltersApply([])}
              onPage={props.onPage}
            />
          </div>
        )}
      </section>

      {mode === 'chart' &&
        charts.map((chart) => (
          <ChartView
            key={chart.id}
            reportTitle={preview.title}
            chart={chart.chart}
            rows={chart.data}
            columns={chart.columns}
            saved={props.charts[chart.id] ?? null}
            isUnfiltered={chart.unfiltered}
            onSavedChange={(next) => props.onChartChange(chart.id, next)}
            isCustomizeOpen={customizeOpenId === chart.id}
            onCustomizeOpenChange={(open) => setCustomizeOpenId(open ? chart.id : null)}
          />
        ))}
    </div>
  );
}
