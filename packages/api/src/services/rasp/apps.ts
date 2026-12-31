import type { ApiRaspAppRow, RaspAppListItem } from './types';

/** What the list of apps calls each way rasp-api records an app as protected. */
const PROTECTED_VIA = { wrapped: 'wrapper', sdk: 'sdk', unknown: null } as const;

/**
 * Reads one of rasp-api's app rows as the list of apps shows it, so the fields
 * still to be agreed with the backend are named here and nowhere else.
 *
 * The same app on two platforms is two items, so an item is identified by both.
 *
 * @param row - The app as rasp-api sent it.
 * @returns The app as the list shows it, with null for whatever was not sent.
 */
export const toRaspAppListItem = (row: ApiRaspAppRow): RaspAppListItem => ({
  id: `${row.appId}:${row.platform}`,
  name: row.name ?? null,
  packageName: row.appId,
  platform: row.platform,
  iconUrl: row.iconUrl ?? null,
  protectedVia: row.path ? PROTECTED_VIA[row.path] : null,
  production: row.production ?? null,
  policy: row.policy ?? null,
  dailyDetections: row.detections?.days ?? null,
  lastActiveAt: row.lastActiveAt ?? row.createdAt,
});
