import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { buildConversationDetail, buildConversationMessage, buildTurn } from '@tests/factories';
import type { ApiConversationEvent } from '@irene/api/services/conversation';

import { applyEvents } from './events';

const running = () =>
  buildTurn({
    status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
    kind: null,
    reply: null,
    report: null,
    thought_seconds: null,
  });

const STATUS = { status: 'running' as const, version: 9 };
const at = '2026-12-02T10:00:00Z';

describe('applyEvents', () => {
  it('collects the steps of each turn and moves the cursor', () => {
    const turn = running();
    const detail = buildConversationDetail([turn]);

    const events: ApiConversationEvent[] = [
      {
        id: 4,
        turn: turn.id,
        type: 'step',
        created_on: at,
        payload: { kind: 'x', label: 'Plan', at },
      },
      {
        id: 5,
        turn: turn.id,
        type: 'step',
        created_on: at,
        payload: { kind: 'y', label: 'Query', at },
      },
    ];

    const applied = applyEvents(detail, { after: 3, steps: {}, kinds: {} }, events, STATUS);

    expect(applied.progress).toEqual({
      after: 5,
      steps: { [turn.id]: ['Plan', 'Query'] },
      kinds: { [turn.id]: ['x', 'y'] },
    });

    expect(applied.detail.conversation).toMatchObject({ status: 'running', version: 9 });
  });

  it('leaves out a Thinking step between the real ones', () => {
    const turn = running();
    const detail = buildConversationDetail([turn]);

    const step = (id: number, kind: string, label: string): ApiConversationEvent => ({
      id,
      turn: turn.id,
      type: 'step',
      created_on: at,
      payload: { kind, label, at },
    });

    const applied = applyEvents(
      detail,
      { after: 0, steps: {}, kinds: {} },
      [
        step(1, 'reading_models', 'Reading Findings'),
        step(2, 'thinking', 'Thinking'),
        step(3, 'running_query', 'Running the query'),
      ],
      STATUS
    );

    expect(applied.progress.steps).toEqual({
      [turn.id]: ['Reading Findings', 'Running the query'],
    });
  });

  it('fills a turn with its reply and report, and finishes it when the conversation goes idle', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'reply',
        created_on: at,
        payload: { text: 'Done', kind: 'report' },
      },
      {
        id: 2,
        turn: turn.id,
        type: 'report',
        created_on: at,
        payload: {
          report_id: 77,
          title: 'Apps',
          report_type: 'xlsx',
          row_count: 12,
          suggestions: ['More'],
        },
      },
      { id: 3, turn: turn.id, type: 'state', created_on: at, payload: { status: 'idle' } },
    ];

    const applied = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events,
      { status: 'idle', version: 10 }
    );

    expect(applied.detail.turns[0]).toMatchObject({
      reply: 'Done',
      kind: 'report',
      suggestions: ['More'],
      report: { id: 77, title: 'Apps', report_type: 'xlsx', row_count: 12 },
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED,
    });

    expect(applied.hasEnded).toBe(true);
  });

  it('records a question and an action', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'question',
        created_on: at,
        payload: { questions: [{ id: 'c', questions: [] }] },
      },
      { id: 2, turn: turn.id, type: 'action', created_on: at, payload: { name: 'save' } },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events,
      STATUS
    );

    expect(detail.turns[0]).toMatchObject({
      kind: 'action',
      questions: [{ id: 'c', questions: [] }],
      action: { name: 'save' },
    });
  });

  it('fails the turn with Luna’s message when the conversation goes idle on an error', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'state',
        created_on: at,
        payload: { status: 'idle', error: true, message: 'No data' },
      },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events,
      { status: 'idle', version: 2 }
    );

    expect(detail.turns[0]).toMatchObject({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
      error_message: 'No data',
    });
  });

  it('marks a turn that is being stopped', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      { id: 1, turn: turn.id, type: 'state', created_on: at, payload: { cancelling: true } },
    ];

    expect(
      applyEvents(
        buildConversationDetail([turn]),
        { after: 0, steps: {}, kinds: {} },
        events,
        STATUS
      ).detail.turns[0].cancel_requested
    ).toBe(true);
  });

  it('keeps and updates messages by their last standing', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'message',
        created_on: at,
        payload: {
          id: 5,
          text: 'Only Android',
          mode: 'send',
          status: 'pending',
          starts_turn: false,
          turn_id: null,
        },
      },
      {
        id: 2,
        turn: turn.id,
        type: 'message',
        created_on: at,
        payload: {
          id: 5,
          text: 'Only Android',
          mode: 'send',
          status: 'delivered',
          starts_turn: false,
          turn_id: turn.id,
        },
      },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events,
      STATUS
    );

    expect(detail.messages).toHaveLength(1);
    expect(detail.messages[0]).toMatchObject({ id: 5, status: 'delivered', turn: turn.id });
  });

  it('asks for the conversation again when an event names a turn it does not hold', () => {
    const detail = buildConversationDetail([buildTurn()]);

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: 999999,
        type: 'step',
        created_on: at,
        payload: { kind: 'x', label: 'Plan', at },
      },
    ];

    const applied = applyEvents(detail, { after: 0, steps: {}, kinds: {} }, events, STATUS);

    expect(applied.hasUnknownTurn).toBe(true);
    expect(applied.progress.steps).toEqual({});
  });

  it('leaves a turn read as finished as it was read', () => {
    const turn = buildTurn({ kind: 'cancelled', reply: null, report: null });

    const events: ApiConversationEvent[] = [
      { id: 1, turn: turn.id, type: 'state', created_on: at, payload: { status: 'idle' } },
    ];

    expect(
      applyEvents(buildConversationDetail([turn]), { after: 0, steps: {}, kinds: {} }, events, {
        status: 'idle',
        version: 3,
      }).detail.turns[0]
    ).toEqual(turn);
  });

  it('changes only the turn an event names, leaving the others as read', () => {
    const done = buildTurn();
    const turn = running();
    const live = { ...turn, id: done.id + 1 };

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: live.id,
        type: 'reply',
        created_on: at,
        payload: { text: 'Here it is', kind: 'reply' },
      },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([done, live]),
      { after: 0, steps: {}, kinds: {} },
      events,
      STATUS
    );

    expect(detail.turns[0]).toEqual(done);
    expect(detail.turns[1]).toMatchObject({ reply: 'Here it is', kind: 'reply' });
  });

  it('takes the words of a reply whose kind it does not know, and leaves the kind alone', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'reply',
        created_on: at,
        payload: { text: 'Working on it', kind: 'chatter' },
      },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events,
      STATUS
    );

    expect(detail.turns[0]).toMatchObject({ reply: 'Working on it', kind: null });
  });

  it('keeps the turn running on a state event that does not end it', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      { id: 1, turn: turn.id, type: 'state', created_on: at, payload: { status: 'running' } },
    ];

    const applied = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events
    );

    expect(applied.detail.turns[0]).toEqual(turn);
    expect(applied.detail.conversation.status).toBe('running');
    expect(applied.hasEnded).toBe(false);
  });

  it('fails the turn with no message when the error carries none', () => {
    const turn = running();

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'state',
        created_on: at,
        payload: { status: 'idle', error: true },
      },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([turn]),
      { after: 0, steps: {}, kinds: {} },
      events
    );

    expect(detail.turns[0]).toMatchObject({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
      error_message: null,
    });

    expect(detail.conversation.status).toBe('idle');
  });

  it('keeps the other messages as they were when one of them changes', () => {
    const turn = running();
    const kept = buildConversationMessage();
    const changed = buildConversationMessage({ id: kept.id + 1, status: 'pending', turn: null });

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'message',
        created_on: at,
        payload: {
          id: changed.id,
          text: changed.text,
          mode: 'send',
          status: 'delivered',
          starts_turn: false,
          turn_id: turn.id,
        },
      },
    ];

    const { detail } = applyEvents(
      buildConversationDetail([turn], { messages: [kept, changed] }),
      { after: 0, steps: {}, kinds: {} },
      events,
      STATUS
    );

    expect(detail.messages[0]).toEqual(kept);
    expect(detail.messages[1]).toMatchObject({ id: changed.id, status: 'delivered' });
  });
});
