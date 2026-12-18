import { queryOptions } from '@tanstack/react-query';

import { RaspService } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** How often the installs, their risk and the quarantine are read again while a page shows them. */
const INSTALLS_REFRESH_MS = 30_000;

/** How often the health figures are read again, as the console it replaces read them. */
const HEALTH_REFRESH_MS = 20_000;

/** How many installs a page holds: the most rasp-api answers in one read. */
export const RASP_INSTALLS_PAGE_SIZE = 200;

/** How many refusals the quarantine lists, newest first. */
export const RASP_QUARANTINE_LIMIT = 100;

/** The install states the registry records, in the order the filter offers them. */
export const RASP_INSTALL_STATES = ['registered', 'quarantined', 'revoked'] as const;

/** One of the install states the registry records. */
export type RaspInstallState = (typeof RASP_INSTALL_STATES)[number];

/** The cache keys of the Installs section, beneath the organization's RASP root. */
export const raspInstallsKeys = {
  installs: (organizationId: string) => [...raspKeys.all(organizationId), 'installs'] as const,
  page: (organizationId: string, state: string, offset: number) =>
    [...raspInstallsKeys.installs(organizationId), 'page', state, offset] as const,
  count: (organizationId: string, state: RaspInstallState) =>
    [...raspInstallsKeys.installs(organizationId), 'count', state] as const,
  risk: (organizationId: string) => [...raspInstallsKeys.installs(organizationId), 'risk'] as const,
  quarantine: (organizationId: string) => [...raspKeys.all(organizationId), 'quarantine'] as const,
  quarantineSummary: (organizationId: string) =>
    [...raspInstallsKeys.quarantine(organizationId), 'summary'] as const,
  quarantineRows: (organizationId: string) =>
    [...raspInstallsKeys.quarantine(organizationId), 'rows'] as const,
  health: (organizationId: string) => [...raspKeys.all(organizationId), 'health'] as const,
  readiness: (organizationId: string) =>
    [...raspKeys.all(organizationId), 'tenant', 'readiness'] as const,

  /** The approvals a revoke or restore request joins, refreshed once one is opened. */
  approvals: (organizationId: string) => [...raspKeys.all(organizationId), 'approvals'] as const,
};

/**
 * Builds the query for one page of installs, newest contact first, narrowed to
 * a state. It is read again every 30 seconds while the page shows it.
 *
 * @param organizationId - The organization whose console it is.
 * @param state - The state to narrow to; empty for every state.
 * @param offset - How many installs precede the page.
 * @returns Query options resolving to the installs and their total.
 */
export const raspInstallsPageOptions = (organizationId: string, state: string, offset: number) =>
  queryOptions({
    queryKey: raspInstallsKeys.page(organizationId, state, offset),
    queryFn: () =>
      RaspService.getInstalls(organizationId, {
        state,
        limit: RASP_INSTALLS_PAGE_SIZE,
        offset,
      }),
    enabled: Boolean(organizationId),
    refetchInterval: INSTALLS_REFRESH_MS,
  });

/**
 * Builds the query for how many installs stand in one state: a read of one row
 * whose answer carries the total.
 *
 * @param organizationId - The organization whose console it is.
 * @param state - The state counted.
 * @returns Query options resolving to the count, undefined when the answer carries none.
 */
export const raspInstallCountOptions = (organizationId: string, state: RaspInstallState) =>
  queryOptions({
    queryKey: raspInstallsKeys.count(organizationId, state),
    queryFn: async () => (await RaspService.getInstalls(organizationId, { state, limit: 1 })).total,
    enabled: Boolean(organizationId),
    refetchInterval: INSTALLS_REFRESH_MS,
  });

/**
 * Builds the query for each install's risk score and the formula behind it,
 * computed by rasp-api on read from the events alone.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the scores and the formula.
 */
export const raspInstallRiskOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspInstallsKeys.risk(organizationId),
    queryFn: () => RaspService.getRisk(organizationId),
    enabled: Boolean(organizationId),
    refetchInterval: INSTALLS_REFRESH_MS,
  });

/**
 * Builds the query for how many reports were quarantined, by reason.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the summary.
 */
export const raspQuarantineSummaryOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspInstallsKeys.quarantineSummary(organizationId),
    queryFn: () => RaspService.getQuarantineSummary(organizationId),
    enabled: Boolean(organizationId),
    refetchInterval: INSTALLS_REFRESH_MS,
  });

/**
 * Builds the query for the newest refusals, `RASP_QUARANTINE_LIMIT` of them.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the refusals, newest first.
 */
export const raspQuarantineRowsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspInstallsKeys.quarantineRows(organizationId),
    queryFn: async () =>
      (await RaspService.getQuarantine(organizationId, RASP_QUARANTINE_LIMIT)).rows,
    enabled: Boolean(organizationId),
    refetchInterval: INSTALLS_REFRESH_MS,
  });

/**
 * Builds the query for the fleet's operational signals: installs reporting and
 * silent, telemetry gaps, policy versions served and the day's events. It is
 * read again every 20 seconds while the page shows it.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the figures.
 */
export const raspHealthOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspInstallsKeys.health(organizationId),
    queryFn: () => RaspService.getHealth(organizationId),
    enabled: Boolean(organizationId),
    refetchInterval: HEALTH_REFRESH_MS,
  });

/**
 * Builds the query for the tenant's readiness: its name, lifecycle state and
 * whether its policy signing key exists.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the readiness.
 */
export const raspTenantReadinessOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspInstallsKeys.readiness(organizationId),
    queryFn: () => RaspService.getTenantReadiness(organizationId),
    enabled: Boolean(organizationId),
  });
