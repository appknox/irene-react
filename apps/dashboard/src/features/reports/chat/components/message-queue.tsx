import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiConversationMessage } from '@irene/api/services/conversation';
import type { IconName } from '@irene/ui/icons/sets';

interface MessageQueueProps {
  messages: ApiConversationMessage[];
  /** Takes the message out of the queue and into the composer. */
  onEdit: (message: ApiConversationMessage) => void;
  onRemove: (messageId: number) => void;
  onSendNow: (messageId: number) => void;
}

/** One row action: an icon button with a tooltip, named for the message it acts on. */
function RowAction({
  label,
  icon,
  onClick,
}: Readonly<{ label: string; icon: IconName; onClick: () => void }>) {
  return (
    <AkTooltip title={label}>
      <AkIconButton size="small" aria-label={label} onClick={onClick}>
        <AkIcon name={icon} />
      </AkIconButton>
    </AkTooltip>
  );
}

/**
 * The messages waiting to run, above the composer like a short to-do list: one
 * row per message in the order they will run, its text cut to one line.
 *
 * Each row can be moved back to the composer to edit (it leaves the queue), removed, or sent
 * now, which hands it to the running turn (or starts it when nothing runs). A
 * steering message not yet read is listed too, and says so.
 *
 * @param props.messages - The waiting messages, oldest first.
 * @param props.onEdit - Takes a message out of the queue to edit it in the composer.
 * @param props.onRemove - Takes a message back.
 * @param props.onSendNow - Promotes a message to the running turn.
 */
export function MessageQueue({
  messages,
  onEdit,
  onRemove,
  onSendNow,
}: Readonly<MessageQueueProps>) {
  if (messages.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={akMT('reportModule.chat.queue.title')}
      className="mx-auto w-full max-w-205 px-8 pb-2"
      data-test-message-queue
    >
      <ul
        className="
          m-0 flex list-none flex-col divide-y divide-border rounded-lg border border-border
          bg-background p-0
        "
      >
        {messages.map((message) => (
          <li
            key={message.id}
            className="flex min-h-9 items-center gap-2 px-3 py-1"
            data-test-queue-row
            data-status={message.status}
          >
            <AkIcon
              name="material-symbols:schedule-send"
              className="shrink-0 text-foreground-muted"
            />

            <AkTypography
              tag="span"
              variant="body2"
              className="min-w-0 flex-1 truncate"
              title={message.text}
            >
              {message.text}
            </AkTypography>

            {message.status === 'pending' && message.mode === 'send' && (
              <AkTypography
                tag="span"
                variant="body3"
                color="textSecondary"
                className="hidden shrink-0 sm:block"
              >
                {akMT('reportModule.chat.posted.pending')}
              </AkTypography>
            )}

            <div className="flex shrink-0 items-center gap-0.5">
              {message.status === 'queued' && (
                <RowAction
                  label={akMT('reportModule.chat.queue.edit', { text: message.text })}
                  icon="material-symbols:edit"
                  onClick={() => onEdit(message)}
                />
              )}

              {message.status === 'queued' && (
                <RowAction
                  label={akMT('reportModule.chat.queue.sendNow', { text: message.text })}
                  icon="material-symbols:arrow-upward"
                  onClick={() => onSendNow(message.id)}
                />
              )}

              <RowAction
                label={akMT('reportModule.chat.queue.remove', { text: message.text })}
                icon="material-symbols:close"
                onClick={() => onRemove(message.id)}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
