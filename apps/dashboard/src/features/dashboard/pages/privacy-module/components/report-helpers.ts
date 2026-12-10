import { ENUMS } from '@irene/enums';
import type { ApiPrivacyReport } from '@irene/api/services/privacy';

/**
 * Whether the server is still putting the report together.
 *
 * @param report - The report as the server last described it.
 * @returns Whether the PDF is being built.
 */
export const isReportBuilding = (report?: ApiPrivacyReport) =>
  report?.pdf_status === ENUMS.PM_REPORT_STATUS.STARTED ||
  report?.pdf_status === ENUMS.PM_REPORT_STATUS.IN_PROGRESS;

/**
 * Whether the report is built and can be downloaded.
 *
 * @param report - The report as the server last described it.
 * @returns Whether the PDF is ready.
 */
export const isReportBuilt = (report?: ApiPrivacyReport) =>
  report?.pdf_status === ENUMS.PM_REPORT_STATUS.COMPLETED;

/** The personal-data scan states that hold the report back. */
export const PII_HOLDS_REPORT: number[] = [
  ENUMS.PM_PII_STATUS.STARTED,
  ENUMS.PM_PII_STATUS.PENDING,
];
