import { queryOptions } from '@tanstack/react-query';

import { RaspService } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** The cache key every read of the reports sits beneath, which refreshes them all. */
export const raspReportsKey = (organizationId: string) =>
  [...raspKeys.all(organizationId), 'reports'] as const;

/** Builds the query for every report. */
export const raspReportsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: [...raspReportsKey(organizationId), 'list'],
    queryFn: async () => (await RaspService.getReports(organizationId)).reports,
    enabled: Boolean(organizationId),
  });

/** Builds the query for one report. */
export const raspReportOptions = (organizationId: string, reportId: string) =>
  queryOptions({
    queryKey: [...raspReportsKey(organizationId), 'one', reportId],
    queryFn: async () => (await RaspService.getReport(organizationId, reportId)).report,
    enabled: Boolean(organizationId),
  });

/** Builds the query for what a report says about the latest period that ended. */
export const raspReportPeriodOptions = (organizationId: string, reportId: string) =>
  queryOptions({
    queryKey: [...raspReportsKey(organizationId), 'period', reportId],
    queryFn: () => RaspService.getReportPeriod(organizationId, reportId),
    enabled: Boolean(organizationId),
  });
