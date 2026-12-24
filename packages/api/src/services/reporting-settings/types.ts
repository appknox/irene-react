/** What an organization's AI reporting mode lets its accounts do. */
export type ReportingCapability = 'generate' | 'preview' | 'download' | 'visualize' | 'save';

/** The organization's AI reporting mode and allowance. */
export interface ApiReportingSettings {
  /** The mode staff set; the capabilities are what the interface reads, never the mode. */
  mode: 'basic' | 'advanced';
  capabilities: ReportingCapability[];
  /** How many reports the organization may generate each month. */
  monthly_report_limit: number;
  /** How many of them are left this month. */
  usage_left: number;
}
