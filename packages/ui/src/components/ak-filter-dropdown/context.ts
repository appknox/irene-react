import { createContext, use } from 'react';

/** What the parts of a filter dropdown share. */
export interface AkFilterDropdownContextValue {
  /** The chosen value, as text. */
  value: string | undefined;

  /** Chooses a value, and closes the panel unless the root says otherwise. */
  choose: (value: string) => void;

  /** Closes the panel. */
  close: () => void;

  /** Names the trigger and the panel's own controls for the tests. */
  testId: string | undefined;
}

export const AkFilterDropdownContext = createContext<AkFilterDropdownContextValue | null>(null);

/**
 * The filter dropdown a part belongs to.
 *
 * @returns What the parts share.
 * @throws When the part is drawn outside an `AkFilterDropdown`.
 */
export function useAkFilterDropdown(): AkFilterDropdownContextValue {
  const context = use(AkFilterDropdownContext);

  if (context === null) {
    throw new Error('A filter dropdown part must be drawn inside an AkFilterDropdown.');
  }

  return context;
}
