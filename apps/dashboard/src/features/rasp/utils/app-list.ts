import type { RaspAppListItem } from '@irene/api/services/rasp';

/** The platforms the list filters by, as rasp-api spells them. */
export const RASP_APP_PLATFORMS = ['android', 'ios'] as const;

/** The ways of protecting an app the list filters by. */
export const RASP_APP_PROTECTED_VIA = ['wrapper', 'sdk'] as const;

/** How many apps a page may hold; the first is what the list opens with. */
export const RASP_APPS_PAGE_SIZES = [12, 24, 48];

/** What narrows the list of apps; an empty value narrows nothing. */
export interface RaspAppListFilters {
  query: string;
  platform: string;
  protectedVia: string;
}

/**
 * What a row calls an app: its name, or its package while it has none.
 *
 * @param app - The app.
 * @returns The name to show.
 */
export const raspAppDisplayName = (app: Pick<RaspAppListItem, 'name' | 'packageName'>) =>
  app.name || app.packageName;

/**
 * Narrows the apps to those matching every filter, last active first.
 *
 * The search matches part of the name or the package, in any letter case.
 *
 * @param apps - Every app of the organization.
 * @param filters - What to narrow them by.
 * @returns The matching apps, in the list's order.
 */
export function narrowRaspApps(apps: RaspAppListItem[], filters: RaspAppListFilters) {
  const needle = filters.query.trim().toLowerCase();

  return apps
    .filter((app) => !filters.platform || app.platform === filters.platform)
    .filter((app) => !filters.protectedVia || app.protectedVia === filters.protectedVia)
    .filter((app) =>
      [app.name ?? '', app.packageName].some((text) => text.toLowerCase().includes(needle))
    )
    .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));
}

/**
 * Adds up the days the trend line draws, so the figure beside it cannot
 * disagree with it.
 *
 * @param days - Detections per day.
 * @returns Their sum.
 */
export const totalRaspDetections = (days: number[]) => days.reduce((sum, day) => sum + day, 0);
