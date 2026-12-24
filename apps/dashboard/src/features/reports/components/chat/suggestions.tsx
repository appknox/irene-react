import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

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
          <AkButton
            variant="outlined"
            color="neutral"
            size="sm"
            disabled={disabled}
            className="rounded-full text-md font-normal"
            onClick={() => onSelect(item)}
          >
            {item}
          </AkButton>
        </li>
      ))}
    </ul>
  );
}
