import { akMT } from '@irene/translations/intl';

/** The four sets of findings, by the segment each one sits under in the address. */
export const PRIVACY_TABS = {
  trackers: 'trackers',
  dangerPerms: 'danger-perms',
  serverLocations: 'server-locations',
  pii: 'pii',
} as const;

/** Which set of findings is being read. */
export type PrivacyTab = (typeof PRIVACY_TABS)[keyof typeof PRIVACY_TABS];

/** The tab a reader lands on, which is the one that needs no scan of its own. */
export const DEFAULT_PRIVACY_TAB: PrivacyTab = PRIVACY_TABS.trackers;

/**
 * Reads a tab from the address, falling back where it names none this screen has.
 *
 * @param value - The segment from the address.
 * @returns The tab to show.
 */
export function toPrivacyTab(value?: string): PrivacyTab {
  const tabs: string[] = Object.values(PRIVACY_TABS);

  return tabs.includes(value ?? '') ? (value as PrivacyTab) : DEFAULT_PRIVACY_TAB;
}

/** What each set of findings is called. */
const PRIVACY_TAB_TITLE_IDS = {
  [PRIVACY_TABS.trackers]: 'privacyModule.trackers',
  [PRIVACY_TABS.dangerPerms]: 'privacyModule.dangerPerms',
  [PRIVACY_TABS.serverLocations]: 'privacyModule.serverLocation',
  [PRIVACY_TABS.pii]: 'privacyModule.pii',
} as const;

/**
 * Names the set of findings an address opens, for the browser tab.
 *
 * @param value - The tab segment from the address.
 * @returns What that set of findings is called.
 */
export function privacyTabTitle(value?: string) {
  return akMT(PRIVACY_TAB_TITLE_IDS[toPrivacyTab(value)]);
}

/** The page sizes the findings lists offer. */
export const FINDINGS_PAGE_SIZES = [10, 25, 50];

/** How many findings a page holds until the reader says otherwise. */
export const DEFAULT_FINDINGS_PAGE_SIZE = 10;
