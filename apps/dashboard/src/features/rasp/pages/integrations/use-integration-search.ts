import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useMemo } from 'react';

import { raspIntegrationSearch, type RaspIntegrationSearch } from './search';

/**
 * What the address of an integration's page says, and how to change it.
 * Changes replace the history entry, so Back leaves the page.
 */
export function useIntegrationSearch() {
  const address = useSearch({ strict: false });
  const navigate = useNavigate();

  const change = useCallback(
    (next: RaspIntegrationSearch) => void navigate({ to: '.', search: next, replace: true }),
    [navigate]
  );

  return { search: useMemo(() => raspIntegrationSearch.parse(address), [address]), change };
}
