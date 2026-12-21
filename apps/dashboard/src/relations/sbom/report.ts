import {
  SBOM_REPORT_STATUS,
  type SbomAiSummary,
  type SbomReport,
  type SbomReportCategory,
  type SbomReportStatus,
} from '@irene/api/services/sbom';

/** The newest report of a category; the server lists the newest first. */
export const latestReport = (reports: readonly SbomReport[], category: SbomReportCategory) =>
  reports.find((report) =>
    category === 'ai_bom' ? report.reportType === 'ai_bom' : report.reportType !== 'ai_bom'
  );

/** Whether the report is being built: started by the worker or already running. */
export const isReportGenerating = (status?: SbomReportStatus) =>
  status === SBOM_REPORT_STATUS.STARTED || status === SBOM_REPORT_STATUS.IN_PROGRESS;

/** Whether the report is built and can be downloaded. */
export const isReportGenerated = (status?: SbomReportStatus) =>
  status === SBOM_REPORT_STATUS.COMPLETED;

/**
 * Whether the report is offered for generating: it is neither built nor being
 * built, so it is pending, failed or has no record at all.
 */
export const canGenerateReport = (status?: SbomReportStatus) =>
  !isReportGenerated(status) && !isReportGenerating(status);

/**
 * Whether to offer the AI-BOM report at all. A scan with zero AI components
 * would only ever produce an empty report, so the row is dropped whatever
 * `aibomSupported` says, which only tells whether the scan ran with AI
 * detection. A summary that is still loading or could not be read (`null` or
 * `undefined`) keeps the row so it does not flicker in and out.
 */
export const hasAiBomComponents = (summary?: Pick<SbomAiSummary, 'total'> | null) =>
  summary === null || summary === undefined || summary.total > 0;
