import { useMemo, useState } from 'react';

import {
  buildViewColumns,
  describeViewChanges,
  fromFilterSections,
  hasViewChanges,
  toFilterSections,
  toViewConfig,
  type FilterCondition,
  type SavedCharts,
  type ViewChanges,
  type ViewColumn,
} from '@/features/reports/utils/report-view/state';

import { akMT } from '@irene/translations/intl';

import type {
  ApiSavedReportColumn,
  ApiSavedReportViewConfig,
} from '@irene/api/services/saved-report';

/** The page a report opens on: its first ten rows. */
export const FIRST_PAGE = { limit: 10, offset: 0 } as const;

/** One page of a report's rows: its size and first row. */
export interface ReportPage {
  limit: number;
  offset: number;
}

/**
 * The page a report shows and how to move it, for a report whose page lives in
 * its route's search params.
 *
 * @interface ReportPageControl
 * @property {ReportPage} page - The page on screen.
 * @property {(page: ReportPage) => void} onPageChange - Moves to another page or page size.
 */
export interface ReportPageControl {
  page: ReportPage;
  onPageChange: (page: ReportPage) => void;
}

/**
 * What changed, in words, for the status chip and the save drawer: "1 column
 * hidden, filters changed".
 *
 * @param changes - What describeViewChanges found.
 * @returns The changes, joined.
 */
export function describeChangesInWords(changes: ViewChanges): string {
  const parts = [
    changes.hiddenColumns > 0 &&
      akMT('reportModule.view.columnsHidden', { count: changes.hiddenColumns }),
    changes.shownColumns > 0 &&
      akMT('reportModule.view.columnsShown', { count: changes.shownColumns }),
    changes.reordered && akMT('reportModule.view.columnsReordered'),
    changes.filtersChanged && akMT('reportModule.view.filtersChanged'),
    changes.chartChanged && akMT('reportModule.view.chartChanged'),
  ];

  return parts.filter((part): part is string => typeof part === 'string').join(', ');
}

/**
 * The settings a report is shown with: the columns, the filters, the page and
 * the chart's settings, starting from the saved view when there is one.
 *
 * The page goes back to the first whenever the filters change. Changes are
 * measured against the saved view, so a saved report knows what is unsaved.
 * A report page keeps its page in its address and passes it in; a report shown
 * outside a route, such as a chat card, keeps it here.
 *
 * @param reportColumns - Every column the report can show, once known.
 * @param savedView - The saved view settings, for a saved report.
 * @param pageControl - The page from the route's search params, and how to move it.
 * @returns The settings, their setters, and what changed since they were saved.
 */
export function useReportView(
  reportColumns: ApiSavedReportColumn[] | undefined,
  savedView?: ApiSavedReportViewConfig | null,
  pageControl?: ReportPageControl
) {
  const baseColumns = useMemo(
    () => (reportColumns ? buildViewColumns(reportColumns, savedView) : []),
    [reportColumns, savedView]
  );

  const savedFilters = useMemo(() => fromFilterSections(savedView?.filters), [savedView]);

  const [editedColumns, setEditedColumns] = useState<ViewColumn[] | null>(null);
  const [editedFilters, setEditedFilters] = useState<FilterCondition[] | null>(null);
  /* Undefined until a chart is changed; a chart put back to how the report drew it has no entry. */
  const [editedCharts, setEditedCharts] = useState<SavedCharts | undefined>(undefined);
  const [ownPage, setOwnPage] = useState<ReportPage>(FIRST_PAGE);
  const page = pageControl?.page ?? ownPage;
  const setPage = pageControl?.onPageChange ?? setOwnPage;

  const columns = editedColumns ?? baseColumns;
  const filters = editedFilters ?? savedFilters;
  const savedCharts = useMemo(() => savedView?.charts ?? {}, [savedView]);
  const charts = editedCharts ?? savedCharts;
  const filterSections = useMemo(() => toFilterSections(filters), [filters]);

  const changes = describeViewChanges(
    { columns: baseColumns, filters: savedFilters, charts: savedCharts },
    { columns, filters, charts }
  );

  return {
    columns,
    filters,
    filterSections,
    page,
    charts,
    changes,
    isChanged: hasViewChanges(changes),
    changesInWords: describeChangesInWords(changes),
    viewConfig: toViewConfig(columns, filters, charts),
    setColumns: setEditedColumns,
    setChart: (id: string, settings: SavedCharts[string] | null) =>
      setEditedCharts((current) => {
        const others = Object.entries(current ?? savedCharts).filter(([key]) => key !== id);

        return Object.fromEntries(settings ? [...others, [id, settings]] : others);
      }),
    resetColumns: () => setEditedColumns(null),
    applyFilters: (next: FilterCondition[]) => {
      setEditedFilters(next);
      setPage({ limit: page.limit, offset: 0 });
    },
    setPage,
    discard: () => {
      setEditedColumns(null);
      setEditedFilters(null);
      setEditedCharts(undefined);
      setPage(FIRST_PAGE);
    },
  };
}

/** The view state a report page works with. */
export type ReportView = ReturnType<typeof useReportView>;
