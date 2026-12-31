/** The states a build can be in, as the list of builds filters by them. */
export const RASP_BUILD_STATUSES = ['ok', 'warn', 'failed', 'queued', 'running'] as const;

export type RaspBuildStatus = (typeof RASP_BUILD_STATUSES)[number];
