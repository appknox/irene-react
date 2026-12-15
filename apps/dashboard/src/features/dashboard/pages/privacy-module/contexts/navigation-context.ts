import { createContext, use } from 'react';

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
