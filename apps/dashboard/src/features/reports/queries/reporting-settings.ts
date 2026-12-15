import { queryOptions } from '@tanstack/react-query';
import { ReportingSettingsService } from '@irene/api/services/reporting-settings';

/** The cache keys for the organization's AI reporting settings. */
export const reportingSettingsKeys = {
  all: () => ['reporting-settings'] as const,
};

/**
 * Builds the query for what the organization's AI reporting mode allows.
 *
 * The mode is set by staff and changes rarely, so a read stays fresh for the
 * session instead of being repeated by each component that asks.
 *
 * @returns Query options resolving to the mode, its capabilities and the monthly allowance.
 */
export const reportingSettingsOptions = () =>
  queryOptions({
    queryKey: reportingSettingsKeys.all(),
    queryFn: () => ReportingSettingsService.getSettings(),
    staleTime: Infinity,
  });
