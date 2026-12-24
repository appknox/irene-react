import { faker } from '@faker-js/faker';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  buildConversation,
  buildConversationDetail,
  buildConversationMessage,
  buildTurn,
} from '@tests/factories';

import { ConversationEndpoints, ConversationService } from '@irene/api/services/conversation';
import { buildAPITestURL, server } from '@tests/server';

describe('ConversationService', () => {
  const conversation = buildConversation();
  const turn = buildTurn();

  /** Answers a verb at a url and hands back what it was sent. */
  const capture = (verb: 'get' | 'post' | 'delete', url: string, respond: () => Response) => {
    const seen: { body?: unknown; search?: string } = {};

    server.use(
      http[verb](buildAPITestURL(url), async ({ request }) => {
        seen.search = new URL(request.url).search;
        seen.body = verb === 'post' ? await request.json().catch(() => undefined) : undefined;

        return respond();
      })
    );

    return seen;
  };

  it('starts a conversation with its first message and a key', async () => {
    const seen = capture('post', ConversationEndpoints.list(), () =>
      HttpResponse.json({ conversation, turn }, { status: 201 })
    );

    await expect(
      ConversationService.startConversation({ text: 'Hi', idempotency_key: 'k1' })
    ).resolves.toEqual({
      conversation,
      turn,
    });

    expect(seen.body).toEqual({ text: 'Hi', idempotency_key: 'k1' });
  });

  it('lists the conversations with the page asked for', async () => {
    const page = { count: 1, next: null, previous: null, results: [conversation] };
    const seen = capture('get', ConversationEndpoints.list(), () => HttpResponse.json(page));

    await expect(ConversationService.getConversations({ limit: 5, offset: 10 })).resolves.toEqual(
      page
    );

    expect(seen.search).toBe('?limit=5&offset=10');
  });

  it('reads a conversation with its turns and messages', async () => {
    const detail = buildConversationDetail([turn], { conversation });

    capture('get', ConversationEndpoints.detail(conversation.id), () => HttpResponse.json(detail));

    await expect(ConversationService.getConversation(conversation.id)).resolves.toEqual(detail);
  });

  it('sends a message with its mode and the version it was written against', async () => {
    const message = buildConversationMessage({ mode: 'queue', status: 'queued' });

    const seen = capture('post', ConversationEndpoints.messages(conversation.id), () =>
      HttpResponse.json({ conversation, message, turn: null }, { status: 201 })
    );

    const body = { text: 'Only Android', mode: 'queue' as const, version: 4 };

    await expect(ConversationService.postMessage(conversation.id, body)).resolves.toEqual({
      conversation,
      message,
      turn: null,
    });

    expect(seen.body).toEqual(body);
  });

  it('takes a queued message back', async () => {
    let removed = false;

    server.use(
      http.delete(buildAPITestURL(ConversationEndpoints.message(conversation.id, 7)), () => {
        removed = true;

        return new HttpResponse(null, { status: 204 });
      })
    );

    await ConversationService.removeMessage(conversation.id, 7);
    expect(removed).toBe(true);
  });

  it('changes a queued message and promotes it to a steering one', async () => {
    const message = buildConversationMessage({ status: 'pending' });
    const seen: unknown[] = [];

    server.use(
      http.patch(
        buildAPITestURL(ConversationEndpoints.message(conversation.id, 7)),
        async ({ request }) => {
          seen.push(await request.json());

          return HttpResponse.json({ message });
        }
      )
    );

    await expect(
      ConversationService.updateMessage(conversation.id, 7, { text: 'new words' })
    ).resolves.toEqual({ message });

    await ConversationService.updateMessage(conversation.id, 7, { mode: 'send' });
    expect(seen).toEqual([{ text: 'new words' }, { mode: 'send' }]);
  });

  it('asks the running turn to stop', async () => {
    let cancelled = false;

    server.use(
      http.post(buildAPITestURL(ConversationEndpoints.cancel(conversation.id)), () => {
        cancelled = true;

        return new HttpResponse(null, { status: 204 });
      })
    );

    await ConversationService.cancel(conversation.id);
    expect(cancelled).toBe(true);
  });

  it('reads the events after a cursor', async () => {
    const page = {
      events: [],
      next_after: 12,
      conversation: { status: 'idle' as const, version: 3 },
    };

    const seen = capture('get', ConversationEndpoints.events(conversation.id), () =>
      HttpResponse.json(page)
    );

    await expect(ConversationService.getEvents(conversation.id, 11)).resolves.toEqual(page);
    expect(seen.search).toBe('?after=11');
  });

  it('opens the event stream resuming after the last event read', async () => {
    const after = faker.number.int({ min: 1, max: 9999 });
    const event = ['id: ', after + 1, '\ndata: ', faker.lorem.word(), '\n\n'].join('');
    const sent: { lastEventId?: string | null } = {};

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.stream(conversation.id)), ({ request }) => {
        sent.lastEventId = request.headers.get('Last-Event-ID');

        return new HttpResponse(event, { headers: { 'Content-Type': 'text/event-stream' } });
      })
    );

    const response = await ConversationService.openEventStream(conversation.id, { after });

    await expect(response.text()).resolves.toBe(event);
    expect(sent.lastEventId).toBe(String(after));
  });
});
