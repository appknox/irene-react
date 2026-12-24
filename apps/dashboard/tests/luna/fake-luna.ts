import {
  buildMockPreview,
  buildMockReport,
  MOCK_REPORT_TITLE,
  MOCK_ROW_COUNT,
  MOCK_STEPS,
  type MockReportScope,
} from '@tests/luna/fixtures';

import { decideOutcome, turnView, type FakeTurn } from '@tests/luna/outcomes';
import type { ApiReport, ApiReportPreview } from '@irene/api/services/report';

import type {
  ApiConversation,
  ApiConversationCreate,
  ApiConversationDetail,
  ApiConversationEvent,
  ApiConversationEvents,
  ApiConversationMessage,
  ApiConversationStarted,
  ApiMessageCreate,
  ApiMessageSent,
  ApiMessageUpdate,
  ApiMessageUpdated,
} from '@irene/api/services/conversation';

/** An event that is due at a time, not yet written to the log. */
interface Scheduled {
  at: number;
  turn: number | null;
  event: Pick<ApiConversationEvent, 'type' | 'payload'>;
}

/** One conversation the fake keeps. */
interface FakeConversation {
  id: string;
  firstText: string;
  turns: FakeTurn[];
  messages: ApiConversationMessage[];
  log: ApiConversationEvent[];
  scheduled: Scheduled[];
  status: 'idle' | 'running';
  version: number;
  createdOn: string;
}

/** A refusal the fake answers with: the status and the body Luna would send. */
export class LunaRefusal extends Error {
  constructor(
    readonly status: number,
    readonly body: Record<string, unknown>
  ) {
    super(`Luna answered ${status}.`);
  }
}

/** A steering message is handed over when the turn it was sent into is this far along. */
const STEER_READ_AT = 0.5;

/** The 409 Luna answers when a message is no longer queued. */
const notQueued = () => new LunaRefusal(409, { error_code: 'MESSAGE_NOT_QUEUED' });

const iso = (time: number) => new Date(time).toISOString();

const isWaiting = (message: ApiConversationMessage) =>
  message.status === 'queued' || message.status === 'pending';

/** The report a turn made gets this id: apart from the turn ids, and stable. */
const reportIdOf = (turnId: number) => turnId + 5000;

/** The events that end a turn: its reply, report, question or action, then the conversation going idle. */
function _endingEvents(turn: FakeTurn): Scheduled['event'][] {
  const { outcome } = turn;
  const events: Scheduled['event'][] = [];

  if (outcome.reply) {
    events.push({ type: 'reply', payload: { text: outcome.reply, kind: outcome.kind ?? 'reply' } });
  }

  if (turn.reportId !== null) {
    events.push({
      type: 'report',
      payload: {
        report_id: turn.reportId,
        title: MOCK_REPORT_TITLE,
        report_type: 'xlsx',
        row_count: MOCK_ROW_COUNT[turn.scope],
        suggestions: outcome.suggestions,
      },
    });
  }

  if (outcome.questions) {
    events.push({ type: 'question', payload: { questions: outcome.questions } });
  }

  if (outcome.action) {
    events.push({ type: 'action', payload: outcome.action });
  }

  events.push({
    type: 'state',
    payload: outcome.failure
      ? { status: 'idle', error: true, message: outcome.failure }
      : { status: 'idle' },
  });

  return events;
}

/** The event that hands a message to a turn, or starts its own. */
const _handOver = (
  message: ApiConversationMessage,
  turnId: number,
  startsTurn: boolean
): Scheduled['event'] => ({
  type: 'message',
  payload: {
    id: message.id,
    text: message.text,
    mode: message.mode,
    status: 'delivered',
    starts_turn: startsTurn,
    turn_id: turnId,
  },
});

/**
 * Luna's report assistant, played on a clock the test drives rather than on a
 * server, behind the MSW handlers `mockLuna` registers.
 *
 * It follows the real API's shape: a turn is pending for a moment, then
 * processing while step events arrive, then ends with its reply, report,
 * question or action and the conversation goes idle. A steering message is
 * handed over half way through; a queued one starts its own turn when the one
 * before ends; stopping ends the turn as cancelled.
 */
export class FakeLuna {
  private readonly conversations = new Map<string, FakeConversation>();
  private nextTurnId = 1000;
  private nextMessageId = 1;

  /** @param now - The clock, in milliseconds; a test moves it by hand. */
  constructor(private readonly now: () => number = () => Date.now()) {}

  /** Starts a conversation with its first message, which starts its first turn. */
  start({ text }: ApiConversationCreate): ApiConversationStarted {
    const conversation: FakeConversation = {
      id: `fake-conversation-${this.conversations.size + 1}`,
      firstText: text,
      turns: [],
      messages: [],
      log: [],
      scheduled: [],
      status: 'idle',
      version: 1,
      createdOn: iso(this.now()),
    };

    this.conversations.set(conversation.id, conversation);

    const turn = this.startTurn(conversation, text, this.now(), false);
    const message = this.addMessage(conversation, text, 'send', 'delivered', turn.id);

    message.starts_turn = true;
    this.sync(conversation);

    return {
      conversation: this.header(conversation),
      message,
      turn: turnView(turn, this.now()),
      last_event_id: conversation.log.at(-1)?.id ?? 0,
    };
  }

  /** Reads a conversation with its turns and messages, as they stand now. */
  detail(id: string): ApiConversationDetail {
    const conversation = this.find(id);

    this.sync(conversation);

    return {
      conversation: this.header(conversation),
      turns: conversation.turns.map((turn) => turnView(turn, this.now())),
      messages: conversation.messages.map((message) => ({ ...message })),
    };
  }

  /** Sends a message: a new turn when idle; while running, a steering message or a queued one. */
  postMessage(id: string, { text, mode = 'send', answers }: ApiMessageCreate): ApiMessageSent {
    const conversation = this.find(id);
    const words = text ?? 'Answers';

    this.sync(conversation);

    if (conversation.status === 'idle') {
      const turn = this.startTurn(conversation, words, this.now(), Boolean(answers));
      const message = this.addMessage(conversation, words, 'send', 'delivered', turn.id);

      message.starts_turn = true;
      this.sync(conversation);

      return this.sent(conversation, message, turnView(turn, this.now()));
    }

    const running = conversation.turns.at(-1);
    const status = mode === 'queue' ? 'queued' : 'pending';
    const message = this.addMessage(conversation, words, mode, status, null);

    if (mode === 'send' && running) {
      this.steer(conversation, running, message);
    }

    conversation.version += 1;

    return this.sent(conversation, message, null);
  }

  /** Takes back a message still waiting; anything else is too late, and answers 409. */
  removeMessage(id: string, messageId: number) {
    const conversation = this.find(id);
    const message = conversation.messages.find((candidate) => candidate.id === messageId);

    this.sync(conversation);

    if (!message || !isWaiting(message)) {
      throw notQueued();
    }

    message.status = 'removed';

    conversation.scheduled = conversation.scheduled.filter(
      ({ event }) =>
        !(event.type === 'message' && 'id' in event.payload && event.payload.id === messageId)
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
      created_on: iso(this.now()),
    });
  }

  /** Changes a queued message: its words, or promoting it to a steering one; any other is too late. */
  updateMessage(
    id: string,
    messageId: number,
    { text, mode }: ApiMessageUpdate
  ): ApiMessageUpdated {
    const conversation = this.find(id);
    const message = conversation.messages.find((candidate) => candidate.id === messageId);

    this.sync(conversation);

    if (message?.status !== 'queued') {
      throw notQueued();
    }

    if (text !== undefined) {
      message.text = text;
    }

    if (mode === 'send') {
      this.sendNow(conversation, message);
    }

    conversation.version += 1;
    this.sync(conversation);

    return { message: { ...message }, conversation: this.header(conversation) };
  }

  /** Stops the running turn, which ends as cancelled. */
  cancel(id: string) {
    const conversation = this.find(id);

    this.sync(conversation);

    const running = conversation.turns.find((turn) => turn.endedAt === null);

    if (!running || running.cancelled) {
      return;
    }

    running.cancelled = true;
    conversation.scheduled = conversation.scheduled.filter((item) => item.turn !== running.id);

    conversation.scheduled.push(
      { at: this.now(), turn: running.id, event: { type: 'state', payload: { cancelling: true } } },
      { at: this.now(), turn: running.id, event: { type: 'state', payload: { status: 'idle' } } }
    );

    this.sync(conversation);
  }

  /** Reads the conversation's events after a cursor. */
  events(id: string, after: number): ApiConversationEvents {
    const conversation = this.find(id);
    const events = this.eventsAfter(id, after);

    return {
      events,
      next_after: events.at(-1)?.id ?? after,
      conversation: { status: conversation.status, version: conversation.version },
    };
  }

  /** The events written after a cursor, once everything due by now is written. */
  eventsAfter(id: string, after: number) {
    const conversation = this.find(id);

    this.sync(conversation);

    return conversation.log.filter((event) => event.id > after);
  }

  /** Whether the fake holds the conversation. */
  has(id: string) {
    return this.conversations.has(id);
  }

  /** Whether the conversation has nothing running. */
  isIdle(id: string) {
    return this.find(id).status === 'idle';
  }

  /** Reads a report a turn made. */
  report(id: number): ApiReport {
    this.reportScope(id);

    return buildMockReport(id);
  }

  /** Reads a page of a report a turn made. */
  preview(id: number, page: { limit: number; offset: number }): ApiReportPreview {
    return buildMockPreview(this.reportScope(id), page);
  }

  private find(id: string) {
    const conversation = this.conversations.get(id);

    if (!conversation) {
      throw new LunaRefusal(404, { message: 'Not found.' });
    }

    return conversation;
  }

  private sent(
    conversation: FakeConversation,
    message: ApiConversationMessage,
    turn: ApiMessageSent['turn']
  ): ApiMessageSent {
    return {
      conversation: this.header(conversation),
      message: { ...message },
      turn,
      last_event_id: conversation.log.at(-1)?.id ?? 0,
    };
  }

  private addMessage(
    conversation: FakeConversation,
    text: string,
    mode: 'send' | 'queue',
    status: ApiConversationMessage['status'],
    turn: number | null
  ) {
    const message: ApiConversationMessage = {
      id: this.nextMessageId,
      text,
      mode,
      status,
      starts_turn: false,
      turn,
      answers: null,
      idempotency_key: null,
      created_on: iso(this.now()),
    };

    this.nextMessageId += 1;
    conversation.messages.push(message);

    return message;
  }

  /** Hands a steering message over at the turn's next step, unless the turn ends first, when it starts the next one. */
  private steer(
    conversation: FakeConversation,
    running: FakeTurn,
    message: ApiConversationMessage
  ) {
    const end = running.startedAt + running.durationMs;
    const at = Math.max(this.now(), running.startedAt + running.durationMs * STEER_READ_AT);

    if (at < end) {
      conversation.scheduled.push({
        at,
        turn: running.id,
        event: _handOver(message, running.id, false),
      });
    }
  }

  /** Promotes a queued message: steering the running turn, or starting its own when none runs. */
  private sendNow(conversation: FakeConversation, message: ApiConversationMessage) {
    const running = conversation.turns.find((turn) => turn.endedAt === null);

    message.mode = 'send';

    if (running) {
      message.status = 'pending';
      this.steer(conversation, running, message);

      return;
    }

    const turn = this.startTurn(conversation, message.text, this.now(), false);

    message.status = 'delivered';
    message.starts_turn = true;
    message.turn = turn.id;
  }

  /** Starts a turn at a moment: schedules the events it will write, from its first step to its end. */
  private startTurn(
    conversation: FakeConversation,
    query: string,
    at: number,
    hasAnswers: boolean
  ) {
    const hasReport = conversation.turns.some((turn) => turn.outcome.kind === 'report');
    const { outcome, scope, duration } = decideOutcome(query, hasAnswers, hasReport);
    const id = this.nextTurnId;

    this.nextTurnId += 1;

    const turn: FakeTurn = {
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

    const share = (part: number) => at + duration * part;

    conversation.turns.push(turn);
    conversation.status = 'running';

    conversation.scheduled.push(
      { at, turn: id, event: { type: 'state', payload: { status: 'running' } } },
      ...MOCK_STEPS.map((step) => ({
        at: share(step.at),
        turn: id,
        event: {
          type: 'step' as const,
          payload: { kind: step.kind, label: step.label, at: iso(share(step.at)) },
        },
      })),
      ..._endingEvents(turn).map((event) => ({ at: at + duration, turn: id, event }))
    );

    return turn;
  }

  /** Starts the next message waiting as a turn, once the one running has ended. */
  private promote(conversation: FakeConversation, at: number) {
    const next = conversation.messages.find(isWaiting);

    if (!next) {
      return;
    }

    const turn = this.startTurn(conversation, next.text, at, false);

    conversation.scheduled.push({ at, turn: turn.id, event: _handOver(next, turn.id, true) });
  }

  /** Writes an event to the log, and lets it change the conversation as the server would. */
  private emit(conversation: FakeConversation, item: Scheduled) {
    const event = {
      id: (conversation.log.at(-1)?.id ?? 0) + 1,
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

      this.promote(conversation, item.at);
    }
  }

  /** Writes every event due by now to the log, in time order, which can start turns that are due too. */
  private sync(conversation: FakeConversation) {
    for (;;) {
      const due = conversation.scheduled
        .filter((item) => item.at <= this.now())
        .sort((a, b) => a.at - b.at)[0];

      if (!due) {
        return;
      }

      conversation.scheduled = conversation.scheduled.filter((item) => item !== due);
      this.emit(conversation, due);
    }
  }

  private header(conversation: FakeConversation): ApiConversation {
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
      updated_on: iso(this.now()),
    };
  }

  private reportScope(reportId: number): MockReportScope {
    for (const conversation of this.conversations.values()) {
      const turn = conversation.turns.find((candidate) => candidate.reportId === reportId);

      if (turn) {
        return turn.scope;
      }
    }

    throw new LunaRefusal(404, { message: 'Not found.' });
  }
}
