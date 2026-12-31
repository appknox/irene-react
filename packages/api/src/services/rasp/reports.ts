/** How often a report covers a new period. */
export const RASP_REPORT_CADENCES = ['daily', 'weekly', 'monthly'] as const;

export type RaspReportCadence = (typeof RASP_REPORT_CADENCES)[number];

/** The days of the month a monthly report can go out on. */
export const RASP_REPORT_MONTH_DAYS = ['1', '15', 'last'] as const;

export type RaspReportMonthDay = (typeof RASP_REPORT_MONTH_DAYS)[number];
