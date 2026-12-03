import {
  CopyAction,
  MessageAction,
  MessageActions,
} from '@/features/reports/chat/components/message-actions';

import { akMT } from '@irene/translations/intl';
import type { ApiConversationMessage } from '@irene/api/services/conversation';

interface UserMessageProps {
  text: string;
  /** For a message sent while Luna worked: how it was sent and where it stands. */
  posted?: Pick<ApiConversationMessage, 'id' | 'mode' | 'status'>;
  /** Sends the same words again, which the page queues while a turn runs. */
  onRerun?: (text: string) => void;
}

/**
 * The reader's message, right-aligned in a bubble, with Copy and Rerun beneath
 * it on hover or focus.
 *
 * Messages still waiting are not drawn here but in the queue above the composer.
 *
 * @param props.text - What was sent.
 * @param props.posted - The message's mode and status, when it was sent into a running turn.
 * @param props.onRerun - Sends the words again as a new message.
 */
export function UserMessage({ text, posted, onRerun }: Readonly<UserMessageProps>) {
  return (
    <div
      className="group/message flex flex-col items-end gap-1"
      data-test-user-message
      data-status={posted?.status}
    >
      <div
        className="
          max-w-[min(560px,80%)] rounded-2xl bg-neutral-100 px-4 py-2.5 text-base leading-snug
          wrap-break-word whitespace-pre-wrap
        "
      >
        {text}
      </div>

      <MessageActions label={akMT('reportModule.chat.actions.label')}>
        <CopyAction text={text} />

        {onRerun && (
          <MessageAction
            label={akMT('reportModule.chat.actions.rerun')}
            icon="material-symbols:replay"
            onClick={() => onRerun(text)}
          />
        )}
      </MessageActions>
    </div>
  );
}
