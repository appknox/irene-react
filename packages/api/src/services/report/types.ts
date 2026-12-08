import type {
  ApiReportChart,
  ApiReportFilterSection,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

/** A report Luna made: what it is and how to draw it, never its rows. Reports never change; a refinement is a new report. */
export interface ApiReport {
  id: number;
  title: string;
  description: string;
  report_type: 'csv' | 'xlsx' | null;
  columns: ApiSavedReportColumn[];
  charts: ApiReportChartSummary[];
  /** The turn that made it. */
  turn: number | null;
  /** The report this one refined. */
  based_on: number | null;
  created_on: string;
}

/** One chart a report draws, without its rows. */
export interface ApiReportChartSummary {
  id: string;
  title: string;
  chart: ApiReportChart;
  /**
   * For a number chart on latest builds: each total's value one build earlier, by field. A null
   * is a total with no earlier value; apps with a single build count as unchanged. Absent
   * when there is nothing to compare.
   */
  previous?: Record<string, number | null>;
  /** What `previous` is against: its label ("vs previous build") and, per total, which direction is good. */
  compare?: ApiReportChartCompare;
}

/** How a number chart's change reads: the comparison's name, and per total the direction that is good news (null when neither is). */
export interface ApiReportChartCompare {
  label: string;
  good: Record<string, 'up' | 'down' | null>;
}

/**
 * One chart of a preview, with the rows it draws. Filters narrow it where it has the
 * filtered column; `unfiltered` is true when a filter named a column it lacks.
 */
export interface ApiReportPreviewChart extends ApiReportChartSummary {
  columns: ApiSavedReportColumn[];
  unfiltered?: boolean;
  data: ApiReportRow[];
}

/** One field a report can be filtered on. */
export interface ApiReportFilterField {
  field: string;
  filter_key?: string;
  label: string;
  type: string;
  is_nullable: boolean;
  /** The values an enum or boolean column takes, as the data holds them. */
  choices?: ApiReportFilterChoice[];
}

/** One pick-list value of a filter, as the filter UI shows and sends it. */
export interface ReportFilterChoice {
  value: string;
  label: string;
}

/**
 * A pick-list value as Luna sends it: a [label, value] pair (the shape the Ember
 * app reads), or an object from an older Luna.
 */
export type ApiReportFilterChoice = readonly [label: string, value: string] | ReportFilterChoice;

/** The filters a report offers, in sections; Luna sends one section for the report's own columns. */
export interface ApiReportFilterDetail {
  id: string;
  model_name: string;
  has_filters: boolean;
  fields: ApiReportFilterField[];
}

/** A page of a report's rows, with every chart it draws and the rows of each. */
export interface ApiReportPreview {
  title: string;
  description: string;
  columns: ApiSavedReportColumn[];
  data: ApiReportRow[];
  pagination: { count: number; limit: number; offset: number };
  filter_details: ApiReportFilterDetail[];
  charts: ApiReportPreviewChart[];
}

/** What a preview asks for. */
export interface ApiReportPreviewRequest {
  limit: number;
  offset: number;
  filter_details?: ApiReportFilterSection[];
}

/** What a download asks for: the columns in order, the format, and the filters. */
export interface ApiReportDownloadRequest {
  title?: string;
  columns: { field: string; label: string }[];
  report_type: 'csv' | 'xlsx';
  filter_details?: ApiReportFilterSection[];
}

/** The organization's AI settings, as its owner sets them. */
export interface ApiOrganizationAiSettings {
  reporting: boolean;
  pii: boolean;
}
