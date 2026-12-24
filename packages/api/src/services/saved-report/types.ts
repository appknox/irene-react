import type { ApiReportChartSummary } from '@irene/api/services/report';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

/** One row of the Saved reports list. */
export interface ApiSavedReportSummary {
  id: number;
  name: string;
  /** The question the report was generated from. */
  query: string;
  /** The report it keeps; saved reports run it live, so its rows are as of today. */
  report: number;
  pinned: boolean;
  pinned_at: string | null;
  /** Whether the report draws a chart, so the list can say "Table + chart" rather than "Table". */
  has_chart: boolean;
  created_on: string;
  updated_on: string;
  /** Email schedules are not built yet, so this is always null. */
  schedule: null;
}

/** A column the report can show. */
export interface ApiSavedReportColumn {
  field: string;
  label: string;
  type: string;
  is_default: boolean;
}

/** What a chart value means, which decides its colour: a severity, a platform or a status. */
export type ChartTone =
  | 'critical'
  | 'high'
  | 'medium'
  | 'low'
  | 'passed'
  | 'untested'
  | 'android'
  | 'ios'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';

/** The chart Luna picked for the report, by fixed rules: which columns go where. */
export interface ApiReportChart {
  type:
    | 'number'
    | 'line'
    | 'bar'
    | 'stacked_bar'
    | 'area'
    | 'horizontal_bar'
    | 'grouped_bar'
    | 'pie'
    | 'donut'
    | 'heatmap'
    | 'bar_line';
  x: string | null;
  y: string[];
  series: string | null;
  /** For a pie or donut: draw the largest this many slices and group the rest. */
  max_slices?: number;
  /**
   * What values of the chart's x or series column mean, by the value as it appears in the
   * rows. Reports saved before Luna sent tones have none.
   */
  tones?: Record<string, ChartTone>;
}

/** One filter section, as the preview takes it. */
export interface ApiReportFilterSection {
  id: string;
  filter_details: Record<string, unknown>;
}

/** One chart's Customize settings, stored as the dashboard gives them. */
export type ApiSavedChartSettings = Record<string, unknown>;

/** The table and chart choices saved with a report. */
export interface ApiSavedReportViewConfig {
  version?: 1;
  /** The shown columns in order; null shows the report's defaults. */
  columns?: string[] | null;
  filters?: ApiReportFilterSection[];
  /** Customize settings per chart, keyed by the chart id the preview sends; a chart left out is as the report drew it. */
  charts?: Record<string, ApiSavedChartSettings>;
}

/** One saved report in full. */
export interface ApiSavedReport extends ApiSavedReportSummary {
  title: string;
  description: string;
  columns: ApiSavedReportColumn[];
  /** The charts the report draws, without rows; the preview carries the rows. */
  charts: ApiReportChartSummary[];
  view_config: ApiSavedReportViewConfig;
}

/** The list as the endpoint sends it: a page, and how many reports an account may keep. */
export interface ApiSavedReportListResponse extends ApiPageEnvelope<ApiSavedReportSummary> {
  max_saved_reports: number;
}

/** What can change on a saved report. */
export interface ApiSavedReportUpdate {
  name?: string;
  view_config?: ApiSavedReportViewConfig;
  pinned?: boolean;
}

/** What saving a generated report sends. */
export interface ApiSaveReportRequest {
  /** The report to keep. */
  report: number;
  name: string;
  view_config?: ApiSavedReportViewConfig;
}

/** One row of a report: column field to value. */
export type ApiReportRow = Record<string, unknown>;

/** What a saved report's download asks for; columns and filters left out use the saved ones. */
export interface ApiSavedReportDownloadRequest {
  report_type: 'csv' | 'xlsx';
  columns?: string[];
  filter_details?: ApiReportFilterSection[];
}

/** What a preview asks for. */
export interface ApiSavedReportPreviewRequest {
  limit: number;
  offset: number;
  filter_details?: ApiReportFilterSection[];
}

/** A Luna refusal: a message written for the reader, and a code naming the case. */
export interface ApiLunaError {
  error: true;
  message: string;
  status_code: number;
  error_code?: string;
}
