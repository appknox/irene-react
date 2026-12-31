import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

import { addRecipients } from '../utils';

/** Props for `RecipientsInput`. */
interface RecipientsInputProps {
  id: string;
  describedBy: string;
  recipients: string[];
  draft: string;
  isInvalid: boolean;
  onChange: (next: { recipients: string[]; draft: string }) => void;
}

/**
 * Email addresses as chips inside one field. Enter, a comma, a paste or leaving
 * the field adds what was typed, and Backspace in the empty field takes the
 * last one away. A text that is no address becomes a chip too, for the form to
 * name it.
 *
 * @param props.id - The field's id, for its label.
 * @param props.describedBy - The id of its hint and error.
 * @param props.recipients - The addresses.
 * @param props.draft - What is typed and not added yet.
 * @param props.isInvalid - Whether the form refused it.
 * @param props.onChange - Called with both after a change.
 */
export function RecipientsInput({
  id,
  describedBy,
  recipients,
  draft,
  isInvalid,
  onChange,
}: Readonly<RecipientsInputProps>) {
  const [isFocused, setIsFocused] = useState(false);

  const add = (text: string) =>
    onChange({ recipients: addRecipients(recipients, text), draft: '' });

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(draft);
    } else if (event.key === 'Backspace' && draft === '') {
      onChange({ recipients: recipients.slice(0, -1), draft });
    }
  };

  const onPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    add(`${draft}${event.clipboardData.getData('text')}`);
  };

  return (
    <div
      className={cn(
        'flex min-h-9 flex-wrap items-center gap-1.5 rounded-sm border border-input p-1 shadow-xs',
        isFocused && 'border-border-strong ring-[3px] ring-border-strong/40',
        isInvalid && 'border-danger'
      )}
    >
      {recipients.map((address) => (
        <span
          key={address}
          className="
            flex max-w-full items-center gap-1 rounded-sm bg-divider py-0.5 pr-0.5 pl-2 text-sm
          "
          data-test-rasp-recipient
        >
          <span className="truncate" title={address}>
            {address}
          </span>

          <button
            type="button"
            aria-label={akMT('rasp.reports.form.removeRecipient', { address })}
            className="flex cursor-pointer rounded-sm p-0.5 hover:bg-hover-light"
            onClick={() =>
              onChange({ recipients: recipients.filter((other) => other !== address), draft })
            }
          >
            <AkIcon name="material-symbols:close" className="size-4" />
          </button>
        </span>
      ))}

      <input
        id={id}
        value={draft}
        aria-describedby={describedBy}
        aria-invalid={isInvalid}
        autoComplete="off"
        className="h-6.5 min-w-40 flex-1 bg-transparent px-2 text-base outline-none"
        onChange={(event) => onChange({ recipients, draft: event.target.value })}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          add(draft);
        }}
      />
    </div>
  );
}
