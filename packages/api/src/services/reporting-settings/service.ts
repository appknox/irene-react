import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import type { ApiReportingSettings } from '@irene/api/services/reporting-settings';

import { ReportingSettingsEndpoints } from './endpoints';

/**
 * Talks to Luna about what the organization's AI reporting mode allows.
 */
export default class ReportingSettingsService {
  /**
   * Fetches the organization's AI reporting mode, the capabilities it grants and its monthly allowance.
   *
   * @returns The settings.
   */
  public static readonly getSettings = () =>
    apiRequest.get<ApiReportingSettings>(ReportingSettingsEndpoints.detail(), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });
}
