import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the organization's AI reporting settings, served by Luna under the v1 namespace as irene's report requests are. */
export const ReportingSettingsEndpoints = {
  /** Reads what the organization's AI reporting mode lets its accounts do (GET). */
  detail: () => `${API_NAMESPACES.v1}/ai_reporting/settings` as const,
};
