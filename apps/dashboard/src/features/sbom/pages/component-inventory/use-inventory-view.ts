import { useEffect, useEffectEvent, useState } from 'react';
import { SBOM_SEARCH_DEBOUNCE_MS, type InventoryParams } from '@/features/sbom/utils/list-params';

const isSame = (a: InventoryParams, b: InventoryParams) =>
  a.query === b.query &&
  a.componentType === b.componentType &&
  a.limit === b.limit &&
  a.offset === b.offset;

/**
 * What the inventory is asked for, and the text in its search box.
 *
 * The text is written to the address after 500 ms of quiet. A type, page or
 * clear is written at once, with whatever the box then holds.
 *
 * What was last asked for is held here as well as in the address, since a
 * navigation takes a moment: a key pressed meanwhile must not be undone by the
 * address arriving, nor a second change be made on top of the old address.
 *
 * @param params - The search, type and page the address names.
 * @param onParamsChange - Writes them to the address.
 */
export function useInventoryView(
  params: InventoryParams,
  onParamsChange: (next: InventoryParams) => void
) {
  const [held, setHeld] = useState({ asked: params, address: params, text: params.query });
  let view = held;

  /* The box follows a query the address changes by itself, and keeps its text when the query is the one it asked for. */
  if (!isSame(params, held.address)) {
    view = {
      asked: params,
      address: params,
      text: params.query === held.asked.query ? held.text : params.query,
    };

    setHeld(view);
  }

  const { asked, text } = view;

  const change = (next: Partial<InventoryParams>) => {
    const changed = { ...asked, query: text, ...next };

    /* A key pressed since this render is kept, and asked for in its turn. */
    setHeld((held) => ({ ...held, asked: changed, text: next.query ?? held.text }));
    onParamsChange(changed);
  };

  /* Takes the box and the type as they are when the typing has stopped. */
  const search = useEffectEvent(() => change({ offset: 0 }));

  useEffect(() => {
    if (text === asked.query) {
      return;
    }

    const timer = setTimeout(() => search(), SBOM_SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [text, asked.query]);

  return {
    asked,
    text,
    /** Whether the text in the box is still to be asked for. */
    isTyping: text !== asked.query,
    setText: (next: string) => setHeld((held) => ({ ...held, text: next })),
    change,
  };
}
