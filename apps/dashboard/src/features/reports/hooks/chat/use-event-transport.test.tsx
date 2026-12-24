import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '@irene/api/query-client';
import { ConversationEndpoints } from '@irene/api/services/conversation/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import type { ApiConversationEvent } from '@irene/api/services/conversation';

import {
  buildConversation,
  buildConversationDetail,
  buildSession,
  buildTurn,
} from '@tests/factories';

import { conversationKeys } from '@/features/reports/queries/reports';
import { renderAtRoute, renderWithProviders } from '@tests/render';
import { mockEventStreamMissing, mockReporting } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

import { CONNECTION_QUIET_MS, HIDDEN_STREAM_MS, useEventTransport } from './use-event-transport';

const at = '2026-12-02T10:00:00Z';
const encoder = new TextEncoder();

const runningTurn = () =>
  buildTurn({
    status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
    kind: null,
    reply: null,
    report: null,
    thought_seconds: null,
  });

/** An event as the stream writes it. */
const sse = (event: ApiConversationEvent) =>
  `id: ${event.id}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;

/** What a test can do with an open stream: write to it, and see whether the page closed it. */
interface OpenStream {
  signal: AbortSignal;
  write: (text: string) => void;
}

/**
 * Answers the conversation's stream with a body that writes `first` and then
 * stays open until the page closes it, and records every stream opened.
 */
const serveOpenStream = (id: string, first = '') => {
  const opened: OpenStream[] = [];

  server.use(
    http.get(buildAPITestURL(ConversationEndpoints.stream(id)), ({ request }) => {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          opened.push({
            signal: request.signal,
            write: (text) => controller.enqueue(encoder.encode(text)),
          });

          if (first) {
            controller.enqueue(encoder.encode(first));
          }

          request.signal.addEventListener('abort', () => controller.close(), { once: true });
        },
      });

      return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } });
    })
  );

  return opened;
};

function Probe({ id }: Readonly<{ id: string }>) {
  const { connectionLost } = useEventTransport(id, { isLoaded: true, isRunning: true, after: 0 });

  return connectionLost ? <p>connection lost</p> : null;
}

describe('how a running conversation is followed', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens one stream, and closes it when the page goes', async () => {
    const conversation = buildConversation({ status: 'running' });
    const opened = serveOpenStream(conversation.id);

    const { unmount } = renderWithProviders(<Probe id={conversation.id} />);

    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0].signal.aborted).toBe(false);

    unmount();

    await waitFor(() => expect(opened[0].signal.aborted).toBe(true));
    expect(opened).toHaveLength(1);
  });

  it('opens the stream afresh when the browser comes back online', async () => {
    const conversation = buildConversation({ status: 'running' });
    const opened = serveOpenStream(conversation.id);

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([runningTurn()], { conversation }))
      )
    );

    renderWithProviders(<Probe id={conversation.id} />);

    await waitFor(() => expect(opened).toHaveLength(1));

    window.dispatchEvent(new Event('online'));

    await waitFor(() => expect(opened).toHaveLength(2));
    expect(opened[0].signal.aborted).toBe(true);
    expect(opened[1].signal.aborted).toBe(false);
  });

  it('says the connection is lost while the browser is offline, and not once it is back', async () => {
    const conversation = buildConversation({ status: 'running' });

    serveOpenStream(conversation.id);

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([runningTurn()], { conversation }))
      )
    );

    renderWithProviders(<Probe id={conversation.id} />);

    window.dispatchEvent(new Event('offline'));
    expect(await screen.findByText('connection lost')).toBeInTheDocument();

    window.dispatchEvent(new Event('online'));
    await waitFor(() => expect(screen.queryByText('connection lost')).not.toBeInTheDocument());
  });

  it('says the connection is lost when the stream has been quiet too long, keep-alives included', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const conversation = buildConversation({ status: 'running' });
    const opened = serveOpenStream(conversation.id);

    renderWithProviders(<Probe id={conversation.id} />);
    await waitFor(() => expect(opened).toHaveLength(1));

    await act(() => vi.advanceTimersByTimeAsync(CONNECTION_QUIET_MS - 5_000));
    opened[0].write(': ping\n\n');
    await act(() => vi.advanceTimersByTimeAsync(10_000));

    expect(screen.queryByText('connection lost')).not.toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(CONNECTION_QUIET_MS));

    expect(screen.getByText('connection lost')).toBeInTheDocument();
  });

  it('applies streamed events to the conversation, and reads it again when the stream ends', async () => {
    const turn = runningTurn();
    const conversation = buildConversation({ status: 'running' });

    const finished = buildTurn({
      ...turn,
      kind: 'reply',
      reply: 'Streamed answer',
      report: null,
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED,
      thought_seconds: 1,
    });

    let reads = 0;

    const events: ApiConversationEvent[] = [
      {
        id: 1,
        turn: turn.id,
        type: 'step',
        created_on: at,
        payload: { kind: 'x', label: 'Streamed step', at },
      },
      {
        id: 2,
        turn: turn.id,
        type: 'reply',
        created_on: at,
        payload: { text: 'Streamed answer', kind: 'reply' },
      },
      { id: 3, turn: turn.id, type: 'state', created_on: at, payload: { status: 'idle' } },
    ];

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () => {
        reads += 1;

        return HttpResponse.json(
          buildConversationDetail(reads > 1 ? [finished] : [turn], {
            conversation: { ...conversation, status: reads > 1 ? 'idle' : 'running' },
          })
        );
      }),
      http.get(
        buildAPITestURL(ConversationEndpoints.stream(conversation.id)),
        () =>
          new HttpResponse(`${events.map(sse).join('')}event: end\ndata: {}\n\n`, {
            headers: { 'Content-Type': 'text/event-stream' },
          })
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    expect(
      await screen.findByText('Streamed answer', undefined, { timeout: 5000 })
    ).toBeInTheDocument();

    await waitFor(() => expect(reads).toBeGreaterThan(1));
  }, 12000);

  it('polls the events once the stream has failed its tries', async () => {
    const conversation = buildConversation({ status: 'running' });
    let polls = 0;
    let opened = 0;

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([runningTurn()], { conversation }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () => {
        polls += 1;

        return HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'running', version: 1 },
        });
      }),
      http.get(buildAPITestURL(ConversationEndpoints.stream(conversation.id)), () => {
        opened += 1;

        return HttpResponse.json({ message: 'busy' }, { status: 503 });
      })
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.type(
      await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') }),
      'x'
    );

    await waitFor(() => expect(polls).toBeGreaterThan(0), { timeout: 10000 });
    expect(opened).toBe(4);
  }, 15000);

  it('polls from the first event at once when the server has no stream', async () => {
    const conversation = buildConversation({ status: 'running' });
    const afters: (string | null)[] = [];

    mockEventStreamMissing();

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), ({ request }) => {
        afters.push(new URL(request.url).searchParams.get('after'));

        return HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'running', version: 1 },
        });
      })
    );

    renderWithProviders(<Probe id={conversation.id} />);

    await waitFor(() => expect(afters[0]).toBe('0'));
  });

  it('closes the stream once the tab has been hidden a minute, and opens it again when the tab is shown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const conversation = buildConversation({ status: 'running' });
    const opened = serveOpenStream(conversation.id);
    let hidden = false;

    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);

    const setHidden = (next: boolean) => {
      hidden = next;
      document.dispatchEvent(new Event('visibilitychange'));
    };

    /* Lets time pass with Luna's keep-alive every 15 seconds, so the stream never goes silent. */
    const passWithKeepAlives = async (ms: number) => {
      for (let passed = 0; passed < ms; passed += 15_000) {
        opened.at(-1)?.write(': ping\n\n');
        await act(() => vi.advanceTimersByTimeAsync(Math.min(15_000, ms - passed)));
      }
    };

    renderWithProviders(<Probe id={conversation.id} />);
    await waitFor(() => expect(opened).toHaveLength(1));

    /* Back within the minute: the stream stays as it was. */
    setHidden(true);
    await passWithKeepAlives(HIDDEN_STREAM_MS / 2);
    setHidden(false);
    await passWithKeepAlives(HIDDEN_STREAM_MS);

    expect(opened).toHaveLength(1);
    expect(opened[0].signal.aborted).toBe(false);

    setHidden(true);
    await passWithKeepAlives(HIDDEN_STREAM_MS);

    expect(opened[0].signal.aborted).toBe(true);

    setHidden(false);

    await waitFor(() => expect(opened).toHaveLength(2));
    expect(opened[1].signal.aborted).toBe(false);
  });

  it('leaves alone the events of a conversation it has not read', async () => {
    const conversation = buildConversation({ status: 'running' });

    const opened = serveOpenStream(
      conversation.id,
      sse({ id: 1, turn: 1, type: 'state', created_on: at, payload: { status: 'idle' } })
    );

    renderWithProviders(<Probe id={conversation.id} />);

    await waitFor(() => expect(opened).toHaveLength(1));

    /* Gives the event written on opening time to arrive and be passed over. */
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    expect(queryClient.getQueryData(conversationKeys.progress(conversation.id))).toBeUndefined();
    expect(queryClient.getQueryData(conversationKeys.detail(conversation.id))).toBeUndefined();
  });
});
