import { beforeEach, describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';

import { createMockReportChatSource } from './mock';
import type { ReportChatDataSource } from './types';

describe('the mock report chat source', () => {
  let clock = 0;
  let source: ReportChatDataSource;

  /** Starts a conversation with a message and returns its id and first turn. */
  const start = async (text: string) => {
    const { conversation, turn } = await source.start({ text });

    return { id: conversation.id, turn };
  };

  beforeEach(() => {
    clock = 0;
    source = createMockReportChatSource({ now: () => clock });
  });

  it('starts running, writes steps as time passes, and goes idle with its report', async () => {
    const { id, turn } = await start('Show open findings');

    expect(turn.status).toBe(ENUMS.AI_REPORTING_REQUEST_STATUS.PENDING);

    clock = 3000;
    const working = await source.events(id, 0);

    expect(working.conversation.status).toBe('running');
    expect(working.events.some((event) => event.type === 'step')).toBe(true);

    expect((await source.conversation(id)).turns[0]).toMatchObject({
      kind: null,
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
    });

    clock = 10_000;
    const done = await source.conversation(id);

    expect(done.conversation).toMatchObject({
      status: 'idle',
      current_report: done.turns[0].report?.id,
    });

    expect(done.turns[0]).toMatchObject({
      kind: 'report',
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED,
    });

    expect(done.turns[0].suggestions.length).toBeGreaterThan(0);
    expect(done.turns[0].thought_seconds).toBeGreaterThan(0);
  });

  it('numbers the events in order and reads only those after a cursor', async () => {
    const { id } = await start('Show findings');

    clock = 10_000;
    const all = await source.events(id, 0);
    const later = await source.events(id, all.events[2].id);

    expect(all.events.map((event) => event.id)).toEqual(
      all.events.map((_event, index) => index + 1)
    );

    expect(later.events[0].id).toBe(all.events[2].id + 1);
    expect((await source.events(id, all.next_after)).events).toEqual([]);
  });

  it.each([
    ['hello there', 'reply'],
    ['which apps are affected', 'question'],
    ['Show findings', 'report'],
  ] as const)('answers "%s" as a %s', async (text, kind) => {
    const { id } = await start(text);

    clock = 10_000;

    expect((await source.conversation(id)).turns[0].kind).toBe(kind);
  });

  it('fails a turn that says so, with a message in the idle event', async () => {
    const { id } = await start('make it fail');

    clock = 10_000;

    expect((await source.conversation(id)).turns[0]).toMatchObject({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
    });

    expect((await source.events(id, 0)).events.at(-1)).toMatchObject({
      type: 'state',
      payload: { status: 'idle', error: true },
    });
  });

  it('answers a request about the report with an action once a report exists', async () => {
    const { id } = await start('Show findings');

    clock = 10_000;
    const sent = await source.postMessage(id, { text: 'Email this every 10 days' });

    expect(sent.turn).not.toBeNull();

    clock = 20_000;

    expect((await source.conversation(id)).turns[1]).toMatchObject({
      kind: 'action',
      action: { name: 'schedule_email', every_days: 10 },
    });
  });

  it('builds the report once the questions are answered', async () => {
    const { id } = await start('which apps');

    clock = 10_000;

    await source.postMessage(id, {
      text: 'Apps: Android only',
      answers: { 'call-1': { Apps: { selected: ['Android only'] } } },
    });

    clock = 20_000;

    const { turns } = await source.conversation(id);

    expect(turns[1].kind).toBe('report');

    expect(
      (await source.preview(turns[1].report?.id ?? 0, { limit: 10, offset: 0 })).pagination.count
    ).toBe(5);

    expect((await source.report(turns[1].report?.id ?? 0)).charts).toHaveLength(1);
  });

  it('ends a stopped turn as cancelled and says it was being stopped', async () => {
    const { id } = await start('Show findings');

    clock = 1000;
    await source.cancel(id);

    const { events } = await source.events(id, 0);

    expect(events.map((event) => event.payload)).toContainEqual({ cancelling: true });

    expect((await source.conversation(id)).turns[0]).toMatchObject({
      kind: 'cancelled',
      cancel_requested: true,
    });

    expect((await source.conversation(id)).conversation.status).toBe('idle');
  });

  it('hands a steering message to the running turn half way through and writes a message event', async () => {
    const { id } = await start('Show findings');
    const sent = await source.postMessage(id, { text: 'Only Android', mode: 'send' });

    expect(sent).toMatchObject({ turn: null, message: { status: 'pending', mode: 'send' } });

    clock = 4000;

    const { messages, turns } = await source.conversation(id);

    expect(messages.find((message) => message.id === sent.message.id)).toMatchObject({
      status: 'delivered',
      turn: turns[0].id,
    });

    expect((await source.events(id, 0)).events.map((event) => event.type)).toContain('message');
    expect(turns).toHaveLength(1);
  });

  it('runs queued messages one turn each when the current one ends, unless one was removed', async () => {
    const { id } = await start('Show findings');
    const queued = await source.postMessage(id, { text: 'hello', mode: 'queue' });
    const removed = await source.postMessage(id, { text: 'Skip me', mode: 'queue' });

    expect(queued.message.status).toBe('queued');

    await source.removeMessage(id, removed.message.id);
    clock = 6000;

    const conversation = await source.conversation(id);

    expect(conversation.turns.map((turn) => turn.query)).toEqual(['Show findings', 'hello']);

    expect(conversation.messages.find((message) => message.id === removed.message.id)?.status).toBe(
      'removed'
    );

    await expect(source.removeMessage(id, removed.message.id)).rejects.toMatchObject({
      response: { status: 409, data: { error_code: 'MESSAGE_NOT_QUEUED' } },
    });
  });

  it('edits a queued message in place and promotes it, and refuses one that is no longer queued', async () => {
    const { id } = await start('Show findings');
    const queued = await source.postMessage(id, { text: 'hello', mode: 'queue' });
    const edited = await source.updateMessage(id, queued.message.id, { text: 'hello again' });

    expect(edited.message).toMatchObject({ text: 'hello again', status: 'queued' });

    const promoted = await source.updateMessage(id, queued.message.id, { mode: 'send' });

    expect(promoted.message).toMatchObject({ mode: 'send', status: 'pending' });

    await expect(
      source.updateMessage(id, queued.message.id, { text: 'too late' })
    ).rejects.toMatchObject({
      response: { status: 409, data: { error_code: 'MESSAGE_NOT_QUEUED' } },
    });
  });

  it('starts a turn straight away when a message arrives after the last one ended', async () => {
    const { id } = await start('hello');

    clock = 10_000;
    const sent = await source.postMessage(id, { text: 'Show findings', mode: 'send' });

    expect(sent.turn).not.toBeNull();
    expect((await source.conversation(id)).turns).toHaveLength(2);
  });

  it('refuses a conversation or report it does not know', async () => {
    await expect(source.conversation('nope')).rejects.toThrow();
    await expect(source.report(1)).rejects.toThrow();
  });
});
