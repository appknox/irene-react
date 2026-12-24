import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { buildConversationMessage, buildTurn } from '@tests/factories';

import { buildMessages, getStepLabels } from './messages';

const NO_STEPS = {};

describe('buildMessages', () => {
  it('lists a step once however often Luna reports it', () => {
    expect(getStepLabels(['Plan', 'Query', 'Query', 'Write'])).toEqual(['Plan', 'Query', 'Write']);
  });

  it('draws a finished report turn as the question, then the reply, the report and the suggestions', () => {
    const turn = buildTurn({ kind: 'report', suggestions: ['Only Android'] });

    const [user, assistant] = buildMessages(
      { turns: [turn], messages: [], steps: NO_STEPS },
      new Set()
    );

    expect(user.parts).toEqual([{ type: 'text', text: turn.query }]);

    expect(assistant.parts.map((part) => part.type)).toEqual([
      'data-progress',
      'text',
      'data-report',
      'data-suggestions',
    ]);

    expect(assistant.parts[2]).toEqual({
      type: 'data-report',
      data: {
        turnId: turn.id,
        reportId: turn.report?.id,
        title: turn.report?.title,
        rowCount: turn.report?.row_count,
      },
    });
  });

  it('offers suggestions only after the latest turn', () => {
    const first = buildTurn({ kind: 'report', suggestions: ['a'] });
    const second = buildTurn({ kind: 'reply', report: null });

    const messages = buildMessages(
      { turns: [first, second], messages: [], steps: NO_STEPS },
      new Set()
    );

    expect(messages[1].parts.map((part) => part.type)).not.toContain('data-suggestions');
  });

  it('shows only the steps while a turn is running', () => {
    const turn = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
      kind: null,
      reply: null,
      report: null,
    });

    expect(
      buildMessages(
        { turns: [turn], messages: [], steps: { [turn.id]: ['Plan', 'Plan'] } },
        new Set()
      )[1].parts
    ).toEqual([
      {
        type: 'data-progress',
        data: { steps: ['Plan'], seconds: turn.thought_seconds, running: true },
      },
    ]);
  });

  it('marks the questions answered once another turn follows', () => {
    const asked = buildTurn({ kind: 'question', questions: [], report: null });
    const next = buildTurn({ kind: 'reply', report: null });

    const [, first] = buildMessages(
      { turns: [asked, next], messages: [], steps: NO_STEPS },
      new Set()
    );

    expect(first.parts.find((part) => part.type === 'data-questions')).toMatchObject({
      data: { answered: true },
    });
  });

  it('puts the answers under the questions and drops the answering turn’s own bubble', () => {
    const asked = buildTurn({ kind: 'question', questions: [], report: null });
    const next = buildTurn({ kind: 'reply', report: null, query: 'Apps: All apps' });
    const answers = { 'call-1': { selected: ['All apps'] } };

    const starter = buildConversationMessage({
      id: 1,
      turn: next.id,
      text: next.query,
      starts_turn: true,
      answers,
    });

    const messages = buildMessages(
      { turns: [asked, next], messages: [starter], steps: NO_STEPS },
      new Set()
    );

    expect(messages.map((message) => message.id)).toEqual([
      `${asked.id}-user`,
      `${asked.id}-assistant`,
      `${next.id}-assistant`,
    ]);

    expect(messages[1].parts.find((part) => part.type === 'data-questions')).toMatchObject({
      data: { answered: true, answers },
    });
  });

  it('keeps the bubble of a message that replied to the questions in words', () => {
    const asked = buildTurn({ kind: 'question', questions: [], report: null });
    const next = buildTurn({ kind: 'reply', report: null });
    const starter = buildConversationMessage({ id: 1, turn: next.id, starts_turn: true });

    const ids = buildMessages(
      { turns: [asked, next], messages: [starter], steps: NO_STEPS },
      new Set()
    ).map((message) => message.id);

    expect(ids).toContain(`${next.id}-user`);
  });

  it('offers the suggestions of a last reply, as of a last report', () => {
    const answered = buildTurn({
      kind: 'reply',
      report: null,
      suggestions: ['Show these as a report'],
    });

    const [, assistant] = buildMessages(
      { turns: [answered], messages: [], steps: NO_STEPS },
      new Set()
    );

    expect(assistant.parts.find((part) => part.type === 'data-suggestions')).toMatchObject({
      data: { items: ['Show these as a report'] },
    });
  });

  it('words a stopped turn and a failed one, and offers to run the last stopped one again', () => {
    const cancelled = buildTurn({ kind: 'cancelled', reply: null, report: null });
    const after = buildTurn({ kind: 'reply', report: null });

    const failed = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
      error_message: 'Broke',
      kind: null,
      report: null,
    });

    expect(
      buildMessages(
        {
          turns: [cancelled],
          messages: [],
          steps: { [cancelled.id]: ['Reading Findings', 'Stopped'] },
          kinds: { [cancelled.id]: ['reading', 'stopped'] },
        },
        new Set()
      )[1].parts
    ).toEqual([
      {
        type: 'data-progress',
        data: {
          steps: ['Reading Findings'],
          seconds: cancelled.thought_seconds,
          running: false,
          stopped: true,
        },
      },
      { type: 'text', text: akMT('reportModule.chat.stopped') },
      { type: 'data-run-again', data: { turnId: cancelled.id } },
    ]);

    expect(
      buildMessages({ turns: [cancelled, after], messages: [], steps: NO_STEPS }, new Set())[1]
        .parts
    ).not.toContainEqual(expect.objectContaining({ type: 'data-run-again' }));

    expect(
      buildMessages({ turns: [failed], messages: [], steps: NO_STEPS }, new Set())[1].parts
    ).toEqual([{ type: 'data-error', data: { turnId: failed.id, message: 'Broke' } }]);
  });

  it('leaves out the message that started a turn, which the turn already shows, and keeps one that only says the same words', () => {
    const turn = buildTurn();

    const starter = buildConversationMessage({
      turn: turn.id,
      text: turn.query,
      starts_turn: true,
    });

    const same = buildConversationMessage({
      id: 9,
      turn: turn.id,
      text: turn.query,
      status: 'delivered',
    });

    const ids = buildMessages(
      { turns: [turn], messages: [starter, same], steps: NO_STEPS },
      new Set()
    ).map((message) => message.id);

    expect(ids).toEqual([`${turn.id}-user`, 'posted-9', `${turn.id}-assistant`]);
  });

  it('places a delivered steering message after its turn’s question, drops a removed one, and leaves waiting ones to the queue', () => {
    const turn = buildTurn();

    const starter = buildConversationMessage({
      id: 1,
      turn: turn.id,
      text: turn.query,
      starts_turn: true,
    });

    const steer = buildConversationMessage({
      id: 2,
      turn: turn.id,
      text: 'read',
      status: 'delivered',
    });

    const waiting = buildConversationMessage({
      id: 3,
      turn: null,
      text: 'waiting',
      status: 'pending',
    });

    const removed = buildConversationMessage({
      id: 4,
      turn: null,
      text: 'dropped',
      status: 'removed',
    });

    const messages = buildMessages(
      { turns: [turn], messages: [starter, steer, waiting, removed], steps: NO_STEPS },
      new Set()
    );

    expect(messages.map((message) => message.id)).toEqual([
      `${turn.id}-user`,
      'posted-2',
      `${turn.id}-assistant`,
    ]);
  });

  it('words a failure Luna gave no reason for in the general way', () => {
    const failed = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
      error_message: null,
      kind: null,
      report: null,
    });

    expect(
      buildMessages({ turns: [failed], messages: [], steps: NO_STEPS }, new Set())[1].parts
    ).toEqual([
      {
        type: 'data-error',
        data: { turnId: failed.id, message: akMT('reportModule.somethingWentWrongDesc') },
      },
    ]);
  });

  it('shows only the reply of a finished turn whose report, action or questions are missing', () => {
    const report = buildTurn({ kind: 'report', report: null, suggestions: [] });
    const action = buildTurn({ kind: 'action', action: null, report: null });
    const unknown = buildTurn({ kind: null, report: null });

    [report, action, unknown].forEach((turn) => {
      const [, assistant] = buildMessages(
        { turns: [turn], messages: [], steps: NO_STEPS },
        new Set()
      );

      expect(assistant.parts.map((part) => part.type)).toEqual(['data-progress', 'text']);
    });
  });

  it('draws a question turn whose questions are missing with no questions', () => {
    const turn = buildTurn({ kind: 'question', questions: null, report: null });

    const [, assistant] = buildMessages(
      { turns: [turn], messages: [], steps: NO_STEPS },
      new Set()
    );

    expect(assistant.parts.at(-1)).toEqual({
      type: 'data-questions',
      data: { turnId: turn.id, questions: [], answered: false },
    });
  });
});
