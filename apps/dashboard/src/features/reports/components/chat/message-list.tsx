import { Fragment } from 'react';

import type { ApiReportAnswers, ApiTurn } from '@irene/api/services/conversation';

import { AssistantMessage } from '@/features/reports/components/chat/assistant-message';
import { ProgressSteps } from '@/features/reports/components/chat/progress-steps';
import { UserMessage } from '@/features/reports/components/chat/user-message';
import type { useConversation } from '@/features/reports/hooks/chat/use-conversation';

/**
 * The conversation's message list, with the reader's pending message at its end.
 *
 * The latest question and what follows it stand in a block at least as tall as
 * the conversation's view (less its bottom padding and the gap above), so as
 * the log keeps to its bottom the question sits at the top of the view, with
 * the progress and the report below it.
 *
 * @param props.chat - The conversation, as `useConversation` reads it.
 * @param props.onSend - Sends a suggestion's words.
 * @param props.onRerun - Sends a message's words again.
 */
export function MessageList(
  props: Readonly<{
    chat: ReturnType<typeof useConversation>;
    onSend: (text: string) => void;
    onRerun: (text: string) => void;
  }>
) {
  const { chat, onSend, onRerun } = props;

  const answer = (answers: ApiReportAnswers, text: string) => chat.send({ text, answers });

  const renderMessage = (message: (typeof chat.messages)[number]) =>
    message.role === 'user' ? (
      <UserMessage
        key={message.id}
        text={message.parts[0]?.type === 'text' ? message.parts[0].text : ''}
        posted={message.posted}
        onRerun={onRerun}
      />
    ) : (
      <AssistantMessage
        key={message.id}
        message={message}
        turns={chat.turns}
        isRunning={chat.isRunning}
        isStopping={chat.isStopping}
        connectionLost={chat.connectionLost}
        onSuggest={onSend}
        onAnswer={answer}
        onRetry={(turn: ApiTurn) => chat.send({ text: turn.query })}
      />
    );

  const lastQuestion = chat.messages.map((message) => message.role).lastIndexOf('user');
  const latestFrom = chat.sending ? chat.messages.length : Math.max(lastQuestion, 0);

  return (
    <Fragment>
      {chat.messages.slice(0, latestFrom).map(renderMessage)}

      <div className="flex min-h-[calc(100cqh-2.75rem)] flex-col gap-7" data-test-latest-exchange>
        {chat.messages.slice(latestFrom).map(renderMessage)}

        {chat.sending && (
          <Fragment>
            <UserMessage text={chat.sending} />

            <ProgressSteps steps={[]} seconds={null} running />
          </Fragment>
        )}
      </div>
    </Fragment>
  );
}
