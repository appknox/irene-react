import type {
  ApiConversationDetail,
  ApiConversationEvent,
  ApiConversationMessage,
  ApiTurn,
  ApiTurnKind,
} from '@irene/api/services/conversation';

import { ENUMS } from '@irene/enums';

/** The steps Luna reported for each turn, by turn id, and how far the events have been read. */
export interface ConversationProgress {
  /** The id of the last event read. */
  after: number;
  steps: Record<number, string[]>;
  /** The kind of each step reported for each turn, in the same order. */
  kinds: Record<number, string[]>;
}

/** What reading a batch of events changed. */
interface AppliedEvents {
  detail: ApiConversationDetail;
  progress: ConversationProgress;
  /** Whether a turn the conversation did not know of took part, so the conversation has to be read again. */
  hasUnknownTurn: boolean;
  /** Whether a turn ended, which the conversation has to be read again for: how long it took, and its final fields. */
  hasEnded: boolean;
}

const KINDS: ApiTurnKind[] = ['report', 'action', 'reply', 'question', 'cancelled'];

/** A message as an event describes it. */
const messageOf = (
  event: Extract<ApiConversationEvent, { type: 'message' }>
): ApiConversationMessage => ({
  id: event.payload.id,
  text: event.payload.text,
  mode: event.payload.mode,
  status: event.payload.status,
  starts_turn: event.payload.starts_turn,
  turn: event.payload.turn_id,
  answers: null,
  idempotency_key: null,
  created_on: event.created_on,
});

/** Changes one turn of the conversation. */
const patchTurn = (
  detail: ApiConversationDetail,
  id: number | null,
  changes: Partial<ApiTurn>
): ApiConversationDetail => ({
  ...detail,
  turns: detail.turns.map((turn) => (turn.id === id ? { ...turn, ...changes } : turn)),
});

/** Applies one event that belongs to a turn the conversation knows. */
function applyTurnEvent(
  detail: ApiConversationDetail,
  event: ApiConversationEvent
): ApiConversationDetail {
  switch (event.type) {
    case 'reply':
      return patchTurn(detail, event.turn, {
        reply: event.payload.text,
        ...(KINDS.includes(event.payload.kind as ApiTurnKind)
          ? { kind: event.payload.kind as ApiTurnKind }
          : {}),
      });
    case 'report':
      return patchTurn(detail, event.turn, {
        kind: 'report',
        suggestions: event.payload.suggestions,
        report: {
          id: event.payload.report_id,
          title: event.payload.title,
          report_type: event.payload.report_type,
          row_count: event.payload.row_count,
          created_on: event.created_on,
        },
      });
    case 'question':
      return patchTurn(detail, event.turn, {
        kind: 'question',
        questions: event.payload.questions,
      });
    case 'action':
      return patchTurn(detail, event.turn, { kind: 'action', action: event.payload });

    case 'state': {
      const { payload } = event;

      if (payload.cancelling) {
        return patchTurn(detail, event.turn, { cancel_requested: true });
      }

      if (payload.status !== 'idle') {
        return detail;
      }

      const turn = detail.turns.find((candidate) => candidate.id === event.turn);

      /* A turn already finished (read from the conversation) stays as it was read. */
      if (
        !turn ||
        turn.status === ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED ||
        turn.status === ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED
      ) {
        return detail;
      }

      return patchTurn(
        detail,
        event.turn,
        payload.error
          ? {
              status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
              error: true,
              error_message: payload.message ?? null,
            }
          : { status: ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED }
      );
    }

    default:
      return detail;
  }
}

/** Puts a message in the conversation, replacing what it was. */
const withMessage = (
  detail: ApiConversationDetail,
  message: ApiConversationMessage
): ApiConversationDetail => ({
  ...detail,
  messages: detail.messages.some((existing) => existing.id === message.id)
    ? detail.messages.map((existing) => (existing.id === message.id ? message : existing))
    : [...detail.messages, message],
});

/** The conversation's standing as the state events in a batch leave it. */
function stateOf(events: ApiConversationEvent[]): { status?: 'idle' | 'running' } {
  const last = events.filter((event) => event.type === 'state' && event.payload.status).at(-1);

  return last?.type === 'state' && last.payload.status ? { status: last.payload.status } : {};
}

/**
 * Applies a batch of events to what the conversation looked like, in order.
 *
 * The log is ordered history, so replaying events the conversation already
 * reflects changes nothing: a turn read as finished stays as read, and a
 * message ends at the last standing the log gave it. Steps are not part of the
 * conversation, so they are kept apart, per turn.
 *
 * @param detail - The conversation as last read.
 * @param progress - The steps so far and the cursor.
 * @param events - The events after the cursor, in order.
 * @param status - Where the conversation stands now, and its version, when the events answer says; a stream does not, so the state events say it.
 * @returns The conversation and progress after the events, and what has to be read again.
 */
export function applyEvents(
  detail: ApiConversationDetail,
  progress: ConversationProgress,
  events: ApiConversationEvent[],
  status?: { status: 'idle' | 'running'; version: number }
): AppliedEvents {
  let next = detail;
  const steps = { ...progress.steps };
  const kinds = { ...progress.kinds };
  let hasUnknownTurn = false;
  let hasEnded = false;

  for (const event of events) {
    if (event.type === 'message') {
      next = withMessage(next, messageOf(event));
    }

    if (event.turn !== null && !next.turns.some((turn) => turn.id === event.turn)) {
      hasUnknownTurn = true;
      continue;
    }

    /* A "Thinking" step (older conversations) says nothing between real steps, so it is not shown. */
    if (event.type === 'step' && event.turn !== null && event.payload.kind !== 'thinking') {
      steps[event.turn] = [...(steps[event.turn] ?? []), event.payload.label];
      kinds[event.turn] = [...(kinds[event.turn] ?? []), event.payload.kind];
    }

    if (event.type === 'state' && event.payload.status === 'idle') {
      hasEnded = true;
    }

    next = applyTurnEvent(next, event);
  }

  return {
    detail: { ...next, conversation: { ...next.conversation, ...(status ?? stateOf(events)) } },
    progress: { after: events.at(-1)?.id ?? progress.after, steps, kinds },
    hasUnknownTurn,
    hasEnded,
  };
}
