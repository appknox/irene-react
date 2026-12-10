import { createContext, use } from 'react';

import type { ApiPrivacyProject } from '@irene/api/services/privacy';

/** What a row's menu can ask the page for. */
export interface RowActionsHandlers {
  onViewReport: (privacyProject: ApiPrivacyProject) => void;
}

/*
  The columns are built once at module scope, so a cell cannot be handed a
  prop the page holds. The page puts the handler here instead and the cell
  reads it.
*/
export const RowActionsContext = createContext<RowActionsHandlers>({ onViewReport: () => {} });

/**
 * What a row's menu does when one of its actions is chosen.
 *
 * @returns The handlers the page supplied.
 */
export const useRowActions = () => use(RowActionsContext);
