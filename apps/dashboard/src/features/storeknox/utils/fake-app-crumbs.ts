import { akMT } from '@irene/translations/intl';
import type { RouteCrumb } from '@/components/route-breadcrumbs/types';

/* The trail these pages share; a page outside it starts its own. */
const GROUP = 'storeknox/fake-apps';

const LISTING_ID = '/dashboard/storeknox/fake-apps';
const LIST_ID = '/dashboard/storeknox/fake-apps/$skApp';
const DETAILS_ID = '/dashboard/storeknox/fake-apps/$skApp/details/$appId';

/**
 * The tabs of one app's list, as the routes they are.
 *
 * The list's crumb links to the tab that was open, so stepping back through the
 * trail returns to the copies the details page was opened from rather than to
 * the first tab.
 */
export const FAKE_APP_TAB_IDS = [
  LIST_ID,
  '/dashboard/storeknox/fake-apps/$skApp/fake-apps',
  '/dashboard/storeknox/fake-apps/$skApp/ignored',
] as const;

/** One of the list's tabs. */
export type FakeAppTabId = (typeof FAKE_APP_TAB_IDS)[number];

/** The listing of every app fake-app detection reports on, which the trail starts at. */
export function fakeAppsListingCrumb(): RouteCrumb {
  return {
    id: LISTING_ID,
    title: akMT('storeknox.fakeAppsTitle'),
    group: GROUP,
    link: { to: LISTING_ID },
    isRoot: true,
  };
}

/**
 * One app's suspected copies, under the listing.
 *
 * @param skApp - The inventory app the list is about.
 * @param packageName - What the app is called in the trail.
 * @param tab - The tab that is open, which the crumb returns to.
 */
export function fakeAppListCrumb(
  skApp: string,
  packageName: string,
  tab: FakeAppTabId = LIST_ID
): RouteCrumb {
  const crumb: RouteCrumb = {
    id: LIST_ID,
    title: packageName,
    group: GROUP,
    link: { to: tab, params: { skApp } },
    parentId: LISTING_ID,
  };

  return { ...crumb, fallback: [{ ...fakeAppsListingCrumb(), isRoot: false }, crumb] };
}

/**
 * One copy's findings, under its app's list.
 *
 * @param skApp - The inventory app the copy imitates.
 * @param appId - The copy.
 * @param packageName - What the app is called in the trail.
 * @param tab - The tab the copy was opened from, for a trail built from scratch.
 */
export function fakeAppDetailsCrumb(
  skApp: string,
  appId: string,
  packageName: string,
  tab: FakeAppTabId = LIST_ID
): RouteCrumb {
  const parent = fakeAppListCrumb(skApp, packageName, tab);

  const crumb: RouteCrumb = {
    id: DETAILS_ID,
    title: akMT('details'),
    group: GROUP,
    link: { to: DETAILS_ID, params: { skApp, appId } },
    parentId: LIST_ID,
  };

  return {
    ...crumb,
    fallback: [
      { ...fakeAppsListingCrumb(), isRoot: false },
      { ...parent, fallback: undefined },
      crumb,
    ],
  };
}
