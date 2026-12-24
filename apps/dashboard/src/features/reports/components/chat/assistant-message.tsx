import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkMessageResponse } from '@irene/ui/ak-message-response';
import type { ApiReportAnswers, ApiTurn } from '@irene/api/services/conversation';

import { ActionCard } from '@/features/reports/components/chat/action-card';
import { ReportPendingSkeleton } from '@/features/reports/components/chat/assistant-skeleton';
import { ProgressSteps } from '@/features/reports/components/chat/progress-steps';
import { QuestionForm } from '@/features/reports/components/chat/question-form';
import { ReportCard } from '@/features/reports/components/chat/report-card';
import { Suggestions } from '@/features/reports/components/chat/suggestions';
import { ReportMessage } from '@/features/reports/components/report-view/report-message';
import type { ChatMessage, ChatPart } from '@/features/reports/utils/chat/messages';

interface AssistantMessageProps {
  message: ChatMessage;
  /** The turns of the conversation, for what a part needs to know about the turn it belongs to. */
  turns: ApiTurn[];
  isRunning: boolean;
  /** Whether Stop was asked for the running turn. */
  isStopping?: boolean;
  /** Whether the connection to Luna is lost while a turn runs. */
  connectionLost?: boolean;
  onSuggest: (text: string) => void;
  onAnswer: (answers: ApiReportAnswers, text: string) => void;
  onRetry: (turn: ApiTurn) => void;
}

/**
 * Luna's side of a turn: its work (live steps and Stop, then "Thought for N
 * seconds"), what it said, and what the turn produced: a report card, an
 * action, questions to answer, or an error with a way to retry. A turn that
 * was stopped can be run again.
 *
 * @param props.message - The assistant message to draw.
 * @param props.turns - The conversation's turns.
 * @param props.isRunning - Whether a turn is running, when nothing can be sent.
 * @param props.isStopping - Whether Stop was asked for the running turn.
 * @param props.connectionLost - Whether the connection to Luna is lost while a turn runs.
 * @param props.onSuggest - Sends a suggested follow-up.
 * @param props.onAnswer - Sends the answers to a turn's questions.
 * @param props.onRetry - Asks a failed or stopped turn's question again.
 */
export function AssistantMessage({
  message,
  turns,
  isRunning,
  isStopping = false,
  connectionLost = false,
  ...handlers
}: Readonly<AssistantMessageProps>) {
  const turnId = Number.parseInt(message.id, 10);
  const turn = turns.find((candidate) => candidate.id === turnId);

  const renderPart = (part: ChatPart, index: number) => {
    switch (part.type) {
      case 'text':
        return (
          <div key={index} data-test-reply>
            <AkMessageResponse mode="static">{part.text}</AkMessageResponse>
          </div>
        );
      case 'data-progress':
        return (
          <ProgressSteps
            key={index}
            steps={part.data.steps}
            seconds={part.data.seconds}
            running={part.data.running}
            stopped={part.data.stopped}
            stopping={isStopping}
            reconnecting={connectionLost}
          />
        );
      case 'data-report-pending':
        return <ReportPendingSkeleton key={index} />;
      case 'data-report':
        return (
          <ReportCard
            key={index}
            reportId={part.data.reportId}
            query={turn?.query ?? ''}
            rowCount={part.data.rowCount}
          />
        );

      case 'data-action': {
        const latest = turns
          .filter((candidate) => candidate.report && candidate.id < part.data.turnId)
          .at(-1);

        return (
          <ActionCard
            key={index}
            turnId={part.data.turnId}
            action={part.data.action}
            live={part.data.live}
            report={latest?.report ? { id: latest.report.id, query: latest.query } : undefined}
          />
        );
      }

      case 'data-questions':
        return (
          <QuestionForm
            key={index}
            calls={part.data.questions}
            answered={part.data.answered}
            answers={part.data.answers}
            disabled={isRunning}
            onSubmit={handlers.onAnswer}
          />
        );
      case 'data-suggestions':
        return (
          <Suggestions
            key={index}
            items={part.data.items}
            disabled={isRunning}
            onSelect={handlers.onSuggest}
          />
        );
      case 'data-run-again':
        return (
          turn && (
            <AkButton
              key={index}
              variant="outlined"
              color="neutral"
              size="sm"
              className="w-fit"
              disabled={isRunning}
              leftIcon={<AkIcon name="material-symbols:replay" />}
              onClick={() => handlers.onRetry(turn)}
              data-test-run-again
            >
              {akMT('reportModule.chat.actions.rerun')}
            </AkButton>
          )
        );
      case 'data-error':
        return (
          <div key={index} role="alert" data-test-turn-error>
            <ReportMessage
              size="inline"
              title={akMT('reportModule.somethingWentWrongHeader')}
              body={part.data.message}
            >
              {turn && (
                <AkButton
                  variant="outlined"
                  color="neutral"
                  size="sm"
                  disabled={isRunning}
                  leftIcon={<AkIcon name="material-symbols:replay" />}
                  onClick={() => handlers.onRetry(turn)}
                  data-test-retry-turn
                >
                  {akMT('reportModule.chat.retry')}
                </AkButton>
              )}
            </ReportMessage>
          </div>
        );
    }
  };

  return (
    <article
      aria-label={akMT('reportModule.chat.assistantLabel')}
      className="flex min-w-0 flex-col gap-3"
      data-test-assistant-message
    >
      {message.parts.map(renderPart)}
    </article>
  );
}
