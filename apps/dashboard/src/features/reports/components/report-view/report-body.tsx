import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import type { ApiReportPreview } from '@irene/api/services/report';

import {
  drawableCharts,
  type FilterCondition,
  type SavedCharts,
  type ViewColumn,
} from '@/features/reports/utils/report-view/state';

import { ChartView } from '@/features/reports/components/chart/chart-view';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import { nextSort, type ReportSort } from '@/features/reports/utils/report-view/table-sort';

import { DefaultFilterBanner, ViewToggle, type ReportViewMode } from './body-toolbar';
import { ColumnsPopover } from './columns-popover';
import { FiltersPopover } from './filters-popover';
import { ReportFrame } from './report-frame';
import { ReportMessage } from './report-message';
import { ReportBodySkeleton } from './report-skeleton';
import { ReportTable } from './report-table';

interface ReportBodyProps {
  preview: ApiReportPreview | undefined;
  isLoading: boolean;
  isPageLoading: boolean;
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

/**
 * The report's data, as the design lays it out. One card holds the
 * default-filter notice, Selected Columns and Advanced Filters, and, for a
 * report with charts, the Table and Chart switch; the table view adds the
 * table to that card, and the chart view puts each chart in its own card under
 * it. Table opens first. Without the visualize capability the report has no
 * charts to show: the switch is left out and the table stays.
 *
 * @param props.preview - The page Luna sent, once it has.
 * @param props.isLoading - Whether the first page is still loading.
 * @param props.isPageLoading - Whether the rows on screen stand in for the page asked for (its
 * first read, or the previous page held while a new page or filter loads), for the table's
 * loading rows. A background refetch of the same page keeps its rows.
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
  const { can } = useReportingCapabilities();
  const [mode, setMode] = useState<ReportViewMode>('table');
  const [sort, setSort] = useState<ReportSort | null>(null);
  /* Kept here, so Customize is open again on coming back to the chart. */
  const [customizeOpenId, setCustomizeOpenId] = useState<string | null>(null);

  if (isLoading) {
    return <ReportBodySkeleton />;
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
  const charts = drawableCharts(preview);
  const hasChart = can('visualize') && charts.length > 0;

  return (
    <ReportFrame>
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

        {(mode === 'table' || !hasChart) && (
          <div className="px-3.5 pb-3.5">
            <ReportTable
              title={preview.title}
              columns={columns}
              rows={preview.data}
              count={preview.pagination.count}
              limit={page.limit}
              offset={page.offset}
              isLoading={props.isPageLoading}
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
        hasChart &&
        charts.map((chart) => (
          <ChartView
            key={chart.id}
            reportTitle={preview.title}
            chart={chart.chart}
            rows={chart.data}
            columns={chart.columns}
            saved={props.charts[chart.id] ?? null}
            isUnfiltered={chart.unfiltered}
            previous={chart.previous}
            compare={chart.compare}
            onSavedChange={(next) => props.onChartChange(chart.id, next)}
            isCustomizeOpen={customizeOpenId === chart.id}
            onCustomizeOpenChange={(open) => setCustomizeOpenId(open ? chart.id : null)}
          />
        ))}
    </ReportFrame>
  );
}
