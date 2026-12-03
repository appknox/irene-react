import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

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

import { setReportChatSource } from '@/features/reports/chat/data-source';
import { apiReportChatSource } from '@/features/reports/chat/data-source/api';
import { renderAtRoute, renderWithProviders } from '@tests/render';
import { mockReporting } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

import { useEventTransport } from './use-event-transport';
import type { ConversationStreamItem } from './stream/run-stream';

const at = '2026-12-02T10:00:00Z';

const runningTurn = () =>
  buildTurn({
    status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
    kind: null,
    reply: null,
    report: null,
    thought_seconds: null,
  });

/** A stream that stays open until aborted, which a test watches. */
async function* hangs(signal: AbortSignal): AsyncGenerator<ConversationStreamItem> {
  await new Promise<void>((resolve) =>
    signal.addEventListener('abort', () => resolve(), { once: true })
  );

  yield* [];
}

/** A stream that fails before it yields anything. */
async function* failing(): AsyncGenerator<ConversationStreamItem> {
  yield* [];
  throw new Error('stream down');
}

function Probe({ id }: Readonly<{ id: string }>) {
  useEventTransport(id, { isLoaded: true, isRunning: true, after: 0 });

  return null;
}

describe('how a running conversation is followed', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => setReportChatSource(apiReportChatSource));

  afterAll(() => setReportChatSource(apiReportChatSource));

  it('opens one stream, and closes it when the page goes', async () => {
    const conversation = buildConversation({ status: 'running' });
    const signals: AbortSignal[] = [];

    setReportChatSource({
      ...apiReportChatSource,
      stream: (_id, _after, signal) => {
        signals.push(signal);

        return hangs(signal);
      },
    });

    const { unmount } = renderWithProviders(<Probe id={conversation.id} />);

    await waitFor(() => expect(signals).toHaveLength(1));
    expect(signals[0].aborted).toBe(false);

    unmount();

    expect(signals[0].aborted).toBe(true);
    expect(signals).toHaveLength(1);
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

    setReportChatSource({
      ...apiReportChatSource,
      conversation: async () => {
        reads += 1;

        return buildConversationDetail(reads > 1 ? [finished] : [turn], {
          conversation: { ...conversation, status: reads > 1 ? 'idle' : 'running' },
        });
      },
      stream: async function* () {
        for (const event of events) {
          yield { type: 'event', event };
        }

        yield { type: 'end' };
      },
    });

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    expect(
      await screen.findByText('Streamed answer', undefined, { timeout: 5000 })
    ).toBeInTheDocument();

    await waitFor(() => expect(reads).toBeGreaterThan(1));
  }, 12000);

  it('polls the events once the stream has failed its tries', async () => {
    const turn = runningTurn();
    const conversation = buildConversation({ status: 'running' });
    let polls = 0;
    let opened = 0;

    setReportChatSource({
      ...apiReportChatSource,
      conversation: async () => buildConversationDetail([turn], { conversation }),
      events: async () => {
        polls += 1;

        return { events: [], next_after: 0, conversation: { status: 'running', version: 1 } };
      },
      stream: () => {
        opened += 1;

        return failing();
      },
    });

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.type(
      await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') }),
      'x'
    );

    await waitFor(() => expect(polls).toBeGreaterThan(0), { timeout: 10000 });
    expect(opened).toBe(4);
  }, 15000);

  it('does not open a stream when polling is asked for', async () => {
    const { setReportChatTransport } = await import('@/features/reports/chat/data-source');
    const conversation = buildConversation({ status: 'running' });
    let opened = 0;

    setReportChatTransport('poll');

    setReportChatSource({
      ...apiReportChatSource,
      conversation: async () => buildConversationDetail([runningTurn()], { conversation }),
      events: async () => ({
        events: [],
        next_after: 0,
        conversation: { status: 'running', version: 1 },
      }),
      stream: () => {
        opened += 1;

        return hangs(new AbortController().signal);
      },
    });

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.stream(conversation.id)), () =>
        HttpResponse.text('')
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);
    await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });
    setReportChatTransport('stream');

    expect(opened).toBe(0);
  }, 12000);
});
