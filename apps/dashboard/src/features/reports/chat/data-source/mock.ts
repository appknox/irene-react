import { AxiosError, AxiosHeaders } from 'axios';

import { ENUMS } from '@irene/enums';

import type {
  ApiConversation,
  ApiConversationDetail,
  ApiConversationEvent,
  ApiConversationMessage,
  ApiMessageCreate,
  ApiMessageSent,
  ApiQuestionCall,
  ApiTurn,
  ApiTurnAction,
  ApiTurnKind,
} from '@irene/api/services/conversation';

import {
  buildMockPreview,
  buildMockReport,
  MOCK_QUESTION_CALLS,
  MOCK_REPORT_TITLE,
  MOCK_STEPS,
  MOCK_SUGGESTIONS,
  readMockAction,
  type MockReportScope,
} from './mock-fixtures';

import type { ReportChatDataSource } from './types';

/** What a mock turn ends as, decided from the message when it starts. */
interface MockOutcome {
  kind: Exclude<ApiTurnKind, 'cancelled'> | null;
  reply: string | null;
  suggestions: string[];
  action: ApiTurnAction | null;
  questions: ApiQuestionCall[] | null;
  failure: string | null;
}

/** A turn the mock is playing. */
interface MockTurn {
  id: number;
  query: string;
  outcome: MockOutcome;
  scope: MockReportScope;
  startedAt: number;
  durationMs: number;
  /** When the turn stopped, once it has. */
  endedAt: number | null;
  cancelled: boolean;
  reportId: number | null;
}

/** An event that is due at a time, not yet written to the log. */
interface Scheduled {
  at: number;
  turn: number | null;
  event: Pick<ApiConversationEvent, 'type' | 'payload'>;
}

/** One conversation the mock keeps. */
interface MockConversation {
  id: string;
  firstText: string;
  turns: MockTurn[];
  messages: ApiConversationMessage[];
  log: ApiConversationEvent[];
  scheduled: Scheduled[];
  status: 'idle' | 'running';
  version: number;
  createdOn: string;
}

/** How long a turn runs before it reaches its outcome, by what it will be. */
const DURATION_MS = {
  report: 5500,
  question: 3000,
  action: 3000,
  reply: 3000,
  failed: 4000,
} as const;

/** A steering message is handed over when the turn it was sent into is this far along. */
const STEER_READ_AT = 0.5;

/** How often the mock's stream looks for events that have come due. */
const STREAM_TICK_MS = 50;

/** What the mock needs from outside, so a test can drive its clock. */
interface MockOptions {
  now?: () => number;
}

const NO_OUTCOME: Omit<MockOutcome, 'kind'> = {
  reply: null,
  suggestions: [],
  action: null,
  questions: null,
  failure: null,
};

/**
 * Decides what a message turns into, from the words in it. The wording is the
 * scenario, so a reviewer triggers each state by typing: "hello" is a reply,
 * "which apps" a question, "email this every 10 days" an action, "fail" an
 * error, and anything else a report.
 *
 * @param message - What was sent.
 * @param hasAnswers - Whether the message answers an earlier question.
 * @param hasReport - Whether the conversation already holds a report to act on.
 * @returns The outcome, which apps a report covers, and how long the turn runs.
 */
function decideOutcome(message: string, hasAnswers: boolean, hasReport: boolean) {
  const text = message.toLowerCase();
  const action = hasReport ? readMockAction(message) : null;
  const scope: MockReportScope = /android/.test(text) ? 'android' : 'all';
  const turn = (outcome: MockOutcome, duration: number) => ({ outcome, scope, duration });

  if (/\b(fail|error|broken)\b/.test(text)) {
    return turn(
      { ...NO_OUTCOME, kind: null, failure: 'Luna could not read the findings data just now.' },
      DURATION_MS.failed
    );
  }

  if (action) {
    const reply = {
      save: 'I opened the save form for this report.',
      download: 'I opened the download options for this report.',
      schedule_email: `I can email this report every ${action.every_days} days.`,
      add_to_dashboard: 'I can add this report to a dashboard.',
    }[action.name];

    return turn({ ...NO_OUTCOME, kind: 'action', reply, action }, DURATION_MS.action);
  }

  if (!hasAnswers && /\b(which|ask me|clarify)\b/.test(text)) {
    const reply = 'A couple of details first, so the report shows what you need.';

    return turn(
      { ...NO_OUTCOME, kind: 'question', reply, questions: MOCK_QUESTION_CALLS },
      DURATION_MS.question
    );
  }

  if (/^(hi|hello|hey|thanks|thank you|help)\b|what can you/.test(text)) {
    const reply =
      'I can build reports from your scan data: open findings by severity, scans per month, SBOM components and more. Describe one, or refine the report on screen.';

    return turn({ ...NO_OUTCOME, kind: 'reply', reply }, DURATION_MS.reply);
  }

  const reply =
    scope === 'android'
      ? 'Done. I filtered the report to the 4 Android apps. Everything else is unchanged.'
      : 'Here are the open findings by severity for your 10 apps, from the latest build of each app.';

  return turn(
    { ...NO_OUTCOME, kind: 'report', reply, suggestions: MOCK_SUGGESTIONS },
    DURATION_MS.report
  );
}

/** The report a turn made gets this id: apart from the turn ids, and stable. */
/** How many rows the mock report has, by what it covers. */
/** The 409 the backend answers when a message is no longer queued. */
const notQueuedError = () =>
  new AxiosError('The message is not queued.', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 409,
    statusText: 'Conflict',
    data: { error_code: 'MESSAGE_NOT_QUEUED' },
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

const MOCK_ROW_COUNT = { all: 10, android: 5 } as const;

const reportIdOf = (turnId: number) => turnId + 5000;

/**
 * Builds a data source that plays conversations from fixtures, on the clock
 * rather than on a server.
 *
 * It follows the real API's shape: a turn is pending for a moment, then
 * processing while step events arrive, then ends with its reply, report,
 * question or action and the conversation goes idle. A steering message is handed
 * over half way through; a queued one starts its own turn when the one before
 * ends; stopping ends the turn as cancelled. Nothing is sent anywhere, and the
 * conversations live as long as the page.
 *
 * @param options.now - The clock, in milliseconds; a test drives it by hand.
 * @returns The data source.
 */
export function createMockReportChatSource({
  now = () => Date.now(),
}: MockOptions = {}): ReportChatDataSource {
  const conversations = new Map<string, MockConversation>();
  let nextTurnId = 1000;
  let nextMessageId = 1;

  const find = (id: string) => {
    const conversation = conversations.get(id);

    if (!conversation) {
      throw new Error(`The mock has no conversation ${id}.`);
    }

    return conversation;
  };

  const iso = (time: number) => new Date(time).toISOString();

  const addMessage = (
    conversation: MockConversation,
    text: string,
    mode: 'send' | 'queue',
    status: ApiConversationMessage['status'],
    turn: number | null,
    startsTurn = false
  ) => {
    const message: ApiConversationMessage = {
      id: nextMessageId,
      text,
      mode,
      status,
      starts_turn: startsTurn,
      turn,
      answers: null,
      idempotency_key: null,
      created_on: iso(now()),
    };

    nextMessageId += 1;
    conversation.messages.push(message);

    return message;
  };

  /** Writes an event to the log, and lets it change the conversation as the server would. */
  const emit = (conversation: MockConversation, item: Scheduled, promote: (at: number) => void) => {
    const last = conversation.log.at(-1);

    const event = {
      id: (last?.id ?? 0) + 1,
      turn: item.turn,
      created_on: iso(item.at),
      ...item.event,
    } as ApiConversationEvent;

    conversation.log.push(event);
    conversation.version += 1;

    if (event.type === 'message') {
      const message = conversation.messages.find((candidate) => candidate.id === event.payload.id);

      if (message) {
        message.status = event.payload.status;
        message.starts_turn = event.payload.starts_turn;
        message.turn = event.payload.turn_id;
      }
    }

    if (event.type === 'state' && event.payload.status === 'idle') {
      const turn = conversation.turns.find((candidate) => candidate.id === event.turn);

      conversation.status = 'idle';

      if (turn) {
        turn.endedAt = item.at;
      }

      promote(item.at);
    }
  };

  const schedule = (conversation: MockConversation, items: Scheduled[]) => {
    conversation.scheduled.push(...items);
  };

  /** Starts a turn at a moment: the events it will write, from its first step to its end. */
  const startTurn = (
    conversation: MockConversation,
    query: string,
    at: number,
    hasAnswers: boolean
  ) => {
    const hasReport = conversation.turns.some((turn) => turn.outcome.kind === 'report');
    const { outcome, scope, duration } = decideOutcome(query, hasAnswers, hasReport);
    const id = nextTurnId;

    nextTurnId += 1;

    const turn: MockTurn = {
      id,
      query,
      outcome,
      scope,
      startedAt: at,
      durationMs: duration,
      endedAt: null,
      cancelled: false,
      reportId: outcome.kind === 'report' ? reportIdOf(id) : null,
    };

    const end = at + duration;
    const at2 = (share: number) => at + duration * share;

    conversation.turns.push(turn);
    conversation.status = 'running';

    const ending: Scheduled['event'][] = [
      ...(outcome.reply
        ? [
            {
              type: 'reply' as const,
              payload: { text: outcome.reply, kind: outcome.kind ?? 'reply' },
            },
          ]
        : []),
      ...(turn.reportId === null
        ? []
        : [
            {
              type: 'report' as const,
              payload: {
                report_id: turn.reportId,
                title: MOCK_REPORT_TITLE,
                report_type: 'xlsx' as const,
                row_count: MOCK_ROW_COUNT[turn.scope],
                suggestions: outcome.suggestions,
              },
            },
          ]),
      ...(outcome.questions
        ? [{ type: 'question' as const, payload: { questions: outcome.questions } }]
        : []),
      ...(outcome.action ? [{ type: 'action' as const, payload: outcome.action }] : []),
      {
        type: 'state' as const,
        payload: outcome.failure
          ? { status: 'idle' as const, error: true, message: outcome.failure }
          : { status: 'idle' as const },
      },
    ];

    schedule(conversation, [
      { at, turn: id, event: { type: 'state', payload: { status: 'running' } } },
      ...MOCK_STEPS.map((step) => ({
        at: at2(step.at),
        turn: id,
        event: {
          type: 'step' as const,
          payload: { kind: step.kind, label: step.label, at: iso(at2(step.at)) },
        },
      })),
      ...ending.map((event) => ({ at: end, turn: id, event })),
    ]);

    return turn;
  };

  /** Starts the next message waiting as a turn, once the one running has ended. */
  const promote = (conversation: MockConversation, at: number) => {
    const next = conversation.messages.find(
      (message) => message.status === 'queued' || message.status === 'pending'
    );

    if (!next) {
      return;
    }

    const turn = startTurn(conversation, next.text, at, false);

    schedule(conversation, [
      {
        at,
        turn: turn.id,
        event: {
          type: 'message',
          payload: {
            id: next.id,
            text: next.text,
            mode: next.mode,
            status: 'delivered',
            starts_turn: true,
            turn_id: turn.id,
          },
        },
      },
    ]);
  };

  /** Writes every event that is due by now to the log, in time order, which can start turns that are due too. */
  const sync = (conversation: MockConversation) => {
    for (;;) {
      const due = conversation.scheduled
        .filter((item) => item.at <= now())
        .sort((a, b) => a.at - b.at)[0];

      if (!due) {
        return;
      }

      conversation.scheduled = conversation.scheduled.filter((item) => item !== due);
      emit(conversation, due, (at) => promote(conversation, at));
    }
  };

  const turnView = (turn: MockTurn): ApiTurn => {
    const ended = turn.endedAt !== null;
    const done = ended && !turn.cancelled;
    const failed = ended && turn.outcome.failure !== null;
    const { outcome } = turn;

    return {
      id: turn.id,
      query: turn.query,
      kind: turn.cancelled ? 'cancelled' : done ? outcome.kind : null,
      reply: done ? outcome.reply : null,
      suggestions: done ? outcome.suggestions : [],
      action: done ? outcome.action : null,
      questions: done ? outcome.questions : null,
      thought_seconds:
        ended && turn.endedAt !== null ? Math.round((turn.endedAt - turn.startedAt) / 1000) : null,
      status: failed
        ? ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED
        : ended
          ? ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED
          : now() - turn.startedAt < 400
            ? ENUMS.AI_REPORTING_REQUEST_STATUS.PENDING
            : ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
      error: failed,
      error_message: failed ? outcome.failure : null,
      cancel_requested: turn.cancelled,
      report:
        done && turn.reportId !== null
          ? {
              id: turn.reportId,
              title: MOCK_REPORT_TITLE,
              report_type: 'xlsx',
              row_count: MOCK_ROW_COUNT[turn.scope],
              created_on: iso(turn.endedAt ?? turn.startedAt),
            }
          : null,
      created_on: iso(turn.startedAt),
      finished_on: ended && turn.endedAt !== null ? iso(turn.endedAt) : null,
    };
  };

  const header = (conversation: MockConversation): ApiConversation => {
    const report = conversation.turns
      .filter((turn) => turn.reportId !== null && turn.endedAt !== null && !turn.cancelled)
      .at(-1);

    return {
      id: conversation.id,
      title: report ? MOCK_REPORT_TITLE : conversation.firstText.slice(0, 80),
      status: conversation.status,
      current_report: report?.reportId ?? null,
      version: conversation.version,
      created_on: conversation.createdOn,
      updated_on: iso(now()),
    };
  };

  const detail = (conversation: MockConversation): ApiConversationDetail => {
    sync(conversation);

    return {
      conversation: header(conversation),
      turns: conversation.turns.map((turn) => turnView(turn)),
      messages: conversation.messages.map((message) => ({ ...message })),
    };
  };

  const reportScope = (reportId: number): MockReportScope => {
    for (const conversation of conversations.values()) {
      const turn = conversation.turns.find((candidate) => candidate.reportId === reportId);

      if (turn) {
        return turn.scope;
      }
    }

    throw new Error(`The mock has no report ${reportId}.`);
  };

  return {
    start: async ({ text }) => {
      const conversation: MockConversation = {
        id: `mock-conversation-${conversations.size + 1}`,
        firstText: text,
        turns: [],
        messages: [],
        log: [],
        scheduled: [],
        status: 'idle',
        version: 1,
        createdOn: iso(now()),
      };

      conversations.set(conversation.id, conversation);

      const turn = startTurn(conversation, text, now(), false);

      const message = addMessage(conversation, text, 'send', 'delivered', turn.id, true);

      sync(conversation);

      return {
        conversation: header(conversation),
        message,
        turn: turnView(turn),
        last_event_id: conversation.log.at(-1)?.id ?? 0,
      };
    },
    conversation: async (id) => detail(find(id)),
    postMessage: async (
      id,
      { text, mode = 'send', answers }: ApiMessageCreate
    ): Promise<ApiMessageSent> => {
      const conversation = find(id);

      sync(conversation);

      const words = text ?? 'Answers';

      if (conversation.status === 'idle') {
        const turn = startTurn(conversation, words, now(), Boolean(answers));
        const message = addMessage(conversation, words, 'send', 'delivered', turn.id, true);

        sync(conversation);

        return {
          conversation: header(conversation),
          message: { ...message },
          turn: turnView(turn),
          last_event_id: conversation.log.at(-1)?.id ?? 0,
        };
      }

      const running = conversation.turns.at(-1);

      const message = addMessage(
        conversation,
        words,
        mode,
        mode === 'queue' ? 'queued' : 'pending',
        null
      );

      const handOverAt = running
        ? Math.max(now(), running.startedAt + running.durationMs * STEER_READ_AT)
        : now();

      /* A steering message is handed over at the turn's next step, unless the turn ends first, when it starts the next one. */
      if (mode === 'send' && running && handOverAt < running.startedAt + running.durationMs) {
        schedule(conversation, [
          {
            at: handOverAt,
            turn: running.id,
            event: {
              type: 'message',
              payload: {
                id: message.id,
                text: words,
                mode,
                status: 'delivered',
                starts_turn: false,
                turn_id: running.id,
              },
            },
          },
        ]);
      }

      conversation.version += 1;

      return {
        conversation: header(conversation),
        message: { ...message },
        turn: null,
        last_event_id: conversation.log.at(-1)?.id ?? 0,
      };
    },
    removeMessage: async (id, messageId) => {
      const conversation = find(id);
      const message = conversation.messages.find((candidate) => candidate.id === messageId);

      sync(conversation);

      /* Like the backend, a message already delivered, started or removed is too late to take back. */
      if (!message || (message.status !== 'queued' && message.status !== 'pending')) {
        throw notQueuedError();
      }

      message.status = 'removed';

      conversation.scheduled = conversation.scheduled.filter(
        (item) =>
          !(
            'id' in item.event.payload &&
            item.event.type === 'message' &&
            item.event.payload.id === messageId
          )
      );

      conversation.version += 1;

      conversation.log.push({
        id: (conversation.log.at(-1)?.id ?? 0) + 1,
        type: 'message',
        turn: null,
        payload: {
          id: message.id,
          text: message.text,
          mode: message.mode,
          status: 'removed',
          starts_turn: false,
          turn_id: null,
        },
        created_on: iso(now()),
      });
    },
    /* Only a queued message can be changed: its words in place, or promoting it to a steering one; any other is too late. */
    updateMessage: async (id, messageId, { text, mode }) => {
      const conversation = find(id);
      const message = conversation.messages.find((candidate) => candidate.id === messageId);

      sync(conversation);

      if (!message || message.status !== 'queued') {
        throw notQueuedError();
      }

      if (text !== undefined) {
        message.text = text;
      }

      if (mode === 'send') {
        const running = conversation.turns.find((turn) => turn.endedAt === null);

        message.mode = 'send';

        if (running) {
          message.status = 'pending';

          schedule(conversation, [
            {
              at: Math.max(now(), running.startedAt + running.durationMs * STEER_READ_AT),
              turn: running.id,
              event: {
                type: 'message',
                payload: {
                  id: message.id,
                  text: message.text,
                  mode: 'send',
                  status: 'delivered',
                  starts_turn: false,
                  turn_id: running.id,
                },
              },
            },
          ]);
        } else {
          const turn = startTurn(conversation, message.text, now(), false);

          message.status = 'delivered';
          message.starts_turn = true;
          message.turn = turn.id;
        }
      }

      conversation.version += 1;
      sync(conversation);

      return { message: { ...message }, conversation: header(conversation) };
    },
    cancel: async (id) => {
      const conversation = find(id);

      sync(conversation);

      const running = conversation.turns.find((turn) => turn.endedAt === null);

      if (!running || running.cancelled) {
        return;
      }

      running.cancelled = true;
      conversation.scheduled = conversation.scheduled.filter((item) => item.turn !== running.id);

      schedule(conversation, [
        { at: now(), turn: running.id, event: { type: 'state', payload: { cancelling: true } } },
        { at: now(), turn: running.id, event: { type: 'state', payload: { status: 'idle' } } },
      ]);

      sync(conversation);
    },
    events: async (id, after) => {
      const conversation = find(id);

      sync(conversation);

      const events = conversation.log.filter((event) => event.id > after);

      return {
        events,
        next_after: events.at(-1)?.id ?? after,
        conversation: { status: conversation.status, version: conversation.version },
      };
    },
    /* The stream a server would hold open: each event as it comes due, then `end` once the conversation is idle. */
    stream: async function* (id, after, signal) {
      const conversation = find(id);
      let cursor = after;

      while (!signal.aborted) {
        sync(conversation);

        for (const event of conversation.log.filter((candidate) => candidate.id > cursor)) {
          cursor = event.id;

          yield { type: 'event', event };
        }

        if (conversation.status === 'idle') {
          yield { type: 'end' };

          return;
        }

        await new Promise((resolve) => setTimeout(resolve, STREAM_TICK_MS));
      }
    },
    report: async (id) => {
      reportScope(id);

      return buildMockReport(id);
    },
    preview: async (id, { limit, offset }) => buildMockPreview(reportScope(id), { limit, offset }),
  };
}
