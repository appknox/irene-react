import { createContext, use } from 'react';

import type { GeoCountry } from '../geo';

/** What a server-location row can ask the tab for. */
export interface GeoRowHandlers {
  onSelect: (country: GeoCountry) => void;
}

/*
  The columns are built once at module scope, so a cell cannot be handed a
  prop the tab holds. The tab puts the handler here instead.
*/
export const GeoRowContext = createContext<GeoRowHandlers>({ onSelect: () => {} });

/**
 * What a server-location row does when it is opened.
 *
 * @returns The handlers the tab supplied.
 */
export const useGeoRow = () => use(GeoRowContext);
