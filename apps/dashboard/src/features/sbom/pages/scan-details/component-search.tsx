import { useEffect, useState } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { SBOM_SEARCH_DEBOUNCE_MS } from '@/features/sbom/utils/list-params';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

/** Props for the `ComponentSearch` component. */
interface ComponentSearchProps {
  /** The search the address holds. */
  query: string;
  /** What the box asks for, also its accessible name. */
  placeholder: string;
  onCommit: (query: string) => void;
}

/**
 * The component search, handed on once the typing has stopped.
 *
 * @param props.query - The search the address holds.
 * @param props.placeholder - The box's placeholder and name.
 * @param props.onCommit - Called with what was typed.
 */
export function ComponentSearch({ query, placeholder, onCommit }: Readonly<ComponentSearchProps>) {
  const [typed, setTyped] = useState(query);
  const [shownQuery, setShownQuery] = useState(query);
  const settled = useDebouncedValue(typed, SBOM_SEARCH_DEBOUNCE_MS);

  /* The box follows a search the address changes by itself, such as when a tab clears it. */
  if (shownQuery !== query) {
    setShownQuery(query);
    setTyped(query);
  }

  useEffect(() => {
    if (settled === typed && typed !== query) {
      onCommit(typed);
    }
  }, [settled, typed, query, onCommit]);

  return (
    <div className="relative w-62.5">
      <AkIcon
        name="material-symbols:search"
        className="
          pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
          text-foreground-muted
        "
      />

      <AkInput
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-8"
        data-test-sbom-scan-search
      />
    </div>
  );
}
