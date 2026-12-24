import { useQuery } from '@tanstack/react-query';

import { reportingSettingsOptions } from '@/features/reports/queries/reporting-settings';
import type { ReportingCapability } from '@irene/api/services/reporting-settings';

/**
 * What the organization's AI reporting mode lets this account do.
 *
 * The interface asks about a capability, never about the mode, so a capability
 * Luna adds later needs no change here. Until the settings arrive, and when
 * they cannot be read, no capability is available: what a mode withholds stays
 * hidden rather than flashing in and out.
 *
 * @returns `can` says whether a capability is granted; `isPending` is true until the settings are read.
 */
export function useReportingCapabilities() {
  const settings = useQuery(reportingSettingsOptions());
  const granted = settings.data?.capabilities ?? [];

  return {
    can: (capability: ReportingCapability) => granted.includes(capability),
    isPending: settings.isPending,
  };
}
