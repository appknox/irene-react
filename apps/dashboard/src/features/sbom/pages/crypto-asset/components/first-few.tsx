import { Fragment, useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

interface FirstFewProps<TItem> {
  items: readonly TItem[];
  limit: number;
  label: string;
  children: (shown: readonly TItem[]) => ReactNode;
}

/**
 * Draws the first few of a list until the rest are asked for, so a long one does not bury what
 * is under it.
 *
 * @param props.items - Everything there is to draw.
 * @param props.limit - How many are drawn at first.
 * @param props.label - What the list holds, which tells one such button from another.
 * @param props.children - Draws the ones it is given.
 */
export function FirstFew<TItem>({ items, limit, label, children }: Readonly<FirstFewProps<TItem>>) {
  const [isExpanded, setIsExpanded] = useState(false);
  const action = isExpanded ? akMT('showLess') : akMT('showMore');

  return (
    <Fragment>
      {children(isExpanded ? items : items.slice(0, limit))}

      {items.length > limit && (
        <AkButton
          variant="text"
          size="sm"
          className="self-start px-0"
          aria-expanded={isExpanded}
          aria-label={`${action}: ${label}`}
          onClick={() => setIsExpanded(!isExpanded)}
          data-test-crypto-asset-show-more
        >
          {action}
        </AkButton>
      )}
    </Fragment>
  );
}
