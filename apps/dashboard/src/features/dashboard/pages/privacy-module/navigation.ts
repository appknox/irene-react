import { createContext, use } from 'react';

/** Where the privacy screens live, which stays the other app's address. */
export const PRIVACY_MODULE_PATH = '/dashboard/privacy-module';

/**
 * The address of one app's privacy findings.
 *
 * @param privacyProjectId - The privacy project the findings belong to.
 * @param tab - Which set of findings, trackers by default.
 * @returns The path, which is the same in both apps.
 */
export const privacyAppDetailsPath = (privacyProjectId: number | string, tab = 'trackers') =>
  `${PRIVACY_MODULE_PATH}/${privacyProjectId}/${tab}`;

/** How a screen asks for another one, which only whatever hosts it can answer. */
export interface PrivacyNavigation {
  openApp?: (privacyProjectId: number, tab?: string) => void;
}

/*
  The embed has no router, and the host owns the address, so navigation arrives
  as a function rather than being reached for. Nothing here means the links
  stand as plain addresses, which every host can follow.
*/
export const PrivacyNavigationContext = createContext<PrivacyNavigation>({});

/**
 * How this screen opens another.
 *
 * @returns What the host supplied, or nothing where it supplied none.
 */
export const usePrivacyNavigation = () => use(PrivacyNavigationContext);
