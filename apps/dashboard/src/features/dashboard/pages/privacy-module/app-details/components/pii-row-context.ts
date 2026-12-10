import { createContext, use } from 'react';

import type { ApiPii } from '@irene/api/services/privacy';

/** What a personal-data row can ask the tab for. */
export interface PiiRowHandlers {
  onOpenCategory: (pii: ApiPii) => void;
}

/*
  The columns are built once at module scope, so a cell cannot be handed a
  prop the tab holds. The tab puts the handler here instead.
*/
export const PiiRowContext = createContext<PiiRowHandlers>({ onOpenCategory: () => {} });

/**
 * What a personal-data row does when it is opened.
 *
 * @returns The handlers the tab supplied.
 */
export const usePiiRow = () => use(PiiRowContext);
