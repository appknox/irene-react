import { akMT } from '@irene/translations/intl';

interface SuggestionsProps {
  items: string[];
  disabled: boolean;
  onSelect: (text: string) => void;
}

/**
 * Follow-ups Luna offers after a report. Choosing one sends its text as the
 * next message.
 *
 * @param props.items - The suggested messages.
 * @param props.disabled - Whether a turn is running, when nothing can be sent.
 * @param props.onSelect - Sends a suggestion.
 */
export function Suggestions({ items, disabled, onSelect }: Readonly<SuggestionsProps>) {
  return (
    <ul
      aria-label={akMT('reportModule.chat.suggestions')}
      className="flex flex-wrap gap-2"
      data-test-suggestions
    >
      {items.map((item) => (
        <li key={item}>
          <button
            type="button"
            disabled={disabled}
            className="
              inline-flex h-8 cursor-pointer items-center rounded-full border border-border-strong
              bg-background px-3 text-md
              hover:bg-hover-light
              focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none
              disabled:cursor-not-allowed disabled:text-foreground-disabled
            "
            onClick={() => onSelect(item)}
          >
            {item}
          </button>
        </li>
      ))}
    </ul>
  );
}
