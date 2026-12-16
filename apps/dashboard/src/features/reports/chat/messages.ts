import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { isTurnDone } from '@/features/reports/queries/reports';

import type {
  ApiConversationMessage,
  ApiQuestionCall,
  ApiReportAnswers,
  ApiTurn,
  ApiTurnAction,
} from '@irene/api/services/conversation';

/**
 * The parts a chat message is made of.
 *
 * Shaped like the AI SDK's `UIMessage` parts — `text`, and `data-*` parts for
 * what is not prose — so that a streaming data source (`useChat` against a
 * Pydantic AI Vercel adapter endpoint) fills the same list and only the
 * source of the messages changes.
 */
export type ChatPart =
  | { type: 'text'; text: string }
  | {
      type: 'data-progress';
      data: { steps: string[]; seconds: number | null; running: boolean; stopped?: boolean };
    }
  | { type: 'data-report-pending' }
  | {
      type: 'data-report';
      data: { turnId: number; reportId: number; title: string; rowCount: number | null };
    }
  | { type: 'data-action'; data: { turnId: number; action: ApiTurnAction; live: boolean } }
  | {
      type: 'data-questions';
      data: {
        turnId: number;
        questions: ApiQuestionCall[];
        answered: boolean;
        /** What the next turn answered them with; null when the reader wrote a message instead. */
        answers?: ApiReportAnswers | null;
      };
    }
  | { type: 'data-suggestions'; data: { items: string[] } }
  | { type: 'data-run-again'; data: { turnId: number } }
  | { type: 'data-error'; data: { turnId: number; message: string } };

/** One message in the conversation, as the AI SDK shapes a `UIMessage`. */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  parts: ChatPart[];
  /** For a message sent while Luna was working: how it was sent and where it stands. */
  posted?: Pick<ApiConversationMessage, 'id' | 'mode' | 'status'>;
}

/**
 * Step labels without repeats, in the order they first appeared, since Luna
 * reports a step again each time it returns to it.
 *
 * @param labels - The labels as reported.
 * @returns The distinct labels.
 */
export const getStepLabels = (labels: string[] = []) => [...new Set(labels)];

/** The assistant's parts for a turn that is finished. */
function buildAnsweredParts(turn: ApiTurn, isLast: boolean, isLive: boolean): ChatPart[] {
  const text: ChatPart[] = turn.reply ? [{ type: 'text', text: turn.reply }] : [];

  switch (turn.kind) {
    case 'report':
      return [
        ...text,
        ...(turn.report
          ? [
              {
                type: 'data-report' as const,
                data: {
                  turnId: turn.id,
                  reportId: turn.report.id,
                  title: turn.report.title,
                  rowCount: turn.report.row_count,
                },
              },
            ]
          : []),
        ...(isLast && turn.suggestions.length > 0
          ? [{ type: 'data-suggestions' as const, data: { items: turn.suggestions } }]
          : []),
      ];
    case 'action':
      return turn.action
        ? [
            ...text,
            { type: 'data-action', data: { turnId: turn.id, action: turn.action, live: isLive } },
          ]
        : text;
    case 'question':
      return [
        ...text,
        {
          type: 'data-questions',
          data: { turnId: turn.id, questions: turn.questions ?? [], answered: !isLast },
        },
      ];
    case 'cancelled':
      return [
        { type: 'text', text: akMT('reportModule.chat.stopped') },
        ...(isLast ? [{ type: 'data-run-again' as const, data: { turnId: turn.id } }] : []),
      ];
    case 'reply':
      return [
        ...text,
        ...(isLast && turn.suggestions.length > 0
          ? [{ type: 'data-suggestions' as const, data: { items: turn.suggestions } }]
          : []),
      ];
    default:
      return text;
  }
}

/** A message sent while Luna worked, as a user bubble that carries its state. */
const toPostedMessage = (message: ApiConversationMessage): ChatMessage => ({
  id: `posted-${message.id}`,
  role: 'user',
  parts: [{ type: 'text', text: message.text }],
  posted: { id: message.id, mode: message.mode, status: message.status },
});

/** The steps that mean a report will follow: the query is running or checked, or the answer is being written. */
const REPORT_STEP_KINDS: ReadonlySet<string> = new Set(['running_query', 'checking', 'answering']);

/** One turn as messages: the user's, and Luna's answer to it. */
function buildTurnMessages(
  turn: ApiTurn,
  steps: string[],
  kinds: string[],
  isLast: boolean,
  liveIds: ReadonlySet<number>
): ChatMessage[] {
  const user: ChatMessage = {
    id: `${turn.id}-user`,
    role: 'user',
    parts: [{ type: 'text', text: turn.query }],
  };

  const assistant = (parts: ChatPart[]): ChatMessage => ({
    id: `${turn.id}-assistant`,
    role: 'assistant',
    parts,
  });

  if (turn.status === ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED) {
    const message = turn.error_message || akMT('reportModule.somethingWentWrongDesc');

    return [user, assistant([{ type: 'data-error', data: { turnId: turn.id, message } }])];
  }

  const running = !isTurnDone(turn);
  const stopped = turn.kind === 'cancelled';
  /* A stopped turn's line already says it stopped, so Luna's own "Stopped" step is not listed under it. */
  const worked = stopped ? steps.filter((_, index) => kinds[index] !== 'stopped') : steps;

  const progress: ChatPart = {
    type: 'data-progress',
    data: {
      steps: getStepLabels(worked),
      seconds: turn.thought_seconds,
      running,
      ...(stopped ? { stopped: true } : {}),
    },
  };

  /* A report is only coming once the turn has run its query, or its report has arrived. */
  const reportComing =
    running && (turn.report !== null || kinds.some((kind) => REPORT_STEP_KINDS.has(kind)));

  return [
    user,
    assistant(
      running
        ? [progress, ...(reportComing ? [{ type: 'data-report-pending' as const }] : [])]
        : [progress, ...buildAnsweredParts(turn, isLast, liveIds.has(turn.id))]
    ),
  ];
}

/**
 * Turns the conversation into the messages the list draws: each turn is the
 * user's message and Luna's answer to it.
 *
 * Messages sent while Luna worked sit where they belong. One Luna has handed
 * over follows the message of the turn it steered. One taken back is not shown.
 * Messages still waiting are not here: the queue above the composer lists them.
 *
 * @param conversation.turns - The turns, oldest first.
 * @param conversation.messages - The messages, oldest first.
 * @param conversation.steps - The step labels of each turn, by turn id.
 * @param conversation.kinds - The step kinds of each turn, by turn id.
 * @param liveIds - Turns that were seen running here, as against loaded already finished.
 * @returns The messages, oldest first.
 */
export function buildMessages(
  conversation: {
    turns: ApiTurn[];
    messages: ApiConversationMessage[];
    steps: Record<number, string[]>;
    kinds?: Record<number, string[]>;
  },
  liveIds: ReadonlySet<number>
): ChatMessage[] {
  const { turns, steps } = conversation;
  /* The message that started a turn is the turn's own question, which the turn already shows. */
  const posted = conversation.messages.filter((message) => !message.starts_turn);

  const handedOver = (turnId: number) =>
    posted.filter((message) => message.status === 'delivered' && message.turn === turnId);

  /* The answers a turn was started with, when it answered the questions before it. */
  const answersOf = (turn: ApiTurn | undefined) =>
    turn
      ? (conversation.messages.find((message) => message.starts_turn && message.turn === turn.id)
          ?.answers ?? null)
      : null;

  const inline = turns.flatMap((turn, index) => {
    const [user, ...rest] = buildTurnMessages(
      turn,
      steps[turn.id] ?? [],
      conversation.kinds?.[turn.id] ?? [],
      index === turns.length - 1,
      liveIds
    );

    const answers = answersOf(turns[index + 1]);
    const assistant = answers ? rest.map((message) => withAnswers(message, answers)) : rest;
    /* Answers show under the questions they answer, so the turn they start needs no bubble of its own. */
    const shown = index > 0 && answersOf(turn) ? [] : [user];

    return [...shown, ...handedOver(turn.id).map(toPostedMessage), ...assistant];
  });

  return inline;
}

/** The message with its questions marked by the answers the next turn sent. */
function withAnswers(message: ChatMessage, answers: ApiReportAnswers): ChatMessage {
  return {
    ...message,
    parts: message.parts.map((part) =>
      part.type === 'data-questions' ? { ...part, data: { ...part.data, answers } } : part
    ),
  };
}
