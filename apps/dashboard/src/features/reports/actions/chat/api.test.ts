import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { buildSession } from '@tests/factories';

import { apiReportChatSource, STREAM_SILENCE_MS } from './api';

const encoder = new TextEncoder();

/** A response whose body arrives in the chunks given, as a network would split it. */
const streamed = (chunks: string[], status = 200) =>
  new Response(
    new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
        controller.close();
      },
    }),
    { status, headers: { 'Content-Type': 'text/event-stream' } }
  );

const eventData = (id: number, type: string, payload: object) =>
  JSON.stringify({ id, turn: 1, type, payload, created_on: '2026-12-02T10:00:00Z' });

/** Reads a stream to its close. */
const collect = async (after = 0) => {
  const items = [];

  for await (const item of apiReportChatSource.stream('c1', after, new AbortController().signal)) {
    items.push(item);
  }

  return items;
};

describe('the API data source stream', () => {
  beforeEach(() => storeSession(buildSession()));

  afterEach(() => vi.restoreAllMocks());

  it('reads events split anywhere, skips heartbeats, and stops at the end', async () => {
    const step = eventData(5, 'step', { kind: 'x', label: 'Plan', at: '' });

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        streamed([
          ': ping\n\nid: 5\nevent: st',
          `ep\ndata: ${step.slice(0, 20)}`,
          `${step.slice(20)}\n\n: ping\n\n`,
          'event: end\ndata: {}\n\nid: 9\nevent: step\ndata: {}\n\n',
        ])
      );

    const items = await collect(4);

    expect(items).toEqual([{ type: 'event', event: JSON.parse(step) }, { type: 'end' }]);

    const [url, init] = fetchMock.mock.calls[0];
    const headers = new Headers(init?.headers);

    expect(String(url)).toContain('/ai_reporting/conversations/c1/stream');
    expect(headers.get('Accept')).toBe('text/event-stream');
    expect(headers.get('Authorization')).toMatch(/^Basic /);
    expect(headers.get('Last-Event-ID')).toBe('4');
  });

  it('sends no Last-Event-ID on the first open, and ignores event types it does not know', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(streamed(['event: novel\ndata: {}\n\n']));

    expect(await collect()).toEqual([]);
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has('Last-Event-ID')).toBe(false);
  });

  it('fails when the stream goes silent, as a dropped connection does', async () => {
    vi.useFakeTimers();

    /* A body that delivers one heartbeat and then nothing, ending only when the request is aborted. */
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) =>
      Promise.resolve(
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode(': ping\n\n'));
              init?.signal?.addEventListener('abort', () => controller.error(init.signal?.reason));
            },
          }),
          { status: 200 }
        )
      )
    );

    const reading = collect();
    const failed = expect(reading).rejects.toThrow('went silent');

    await vi.advanceTimersByTimeAsync(STREAM_SILENCE_MS);
    await failed;

    vi.useRealTimers();
  });

  it('fails with the status when the stream is refused, having heard nothing', async () => {
    const onHeard = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('no', { status: 502 }));

    const reading = (async () => {
      for await (const item of apiReportChatSource.stream(
        'c1',
        0,
        new AbortController().signal,
        onHeard
      )) {
        expect.unreachable(`a refused stream yielded ${item.type}`);
      }
    })();

    await expect(reading).rejects.toMatchObject({ status: 502 });
    expect(onHeard).not.toHaveBeenCalled();
  });

  it('tells of every piece the server sends, keep-alives included', async () => {
    const onHeard = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      streamed([': ping\n\n', 'event: end\ndata: {}\n\n'])
    );

    for await (const item of apiReportChatSource.stream(
      'c1',
      0,
      new AbortController().signal,
      onHeard
    )) {
      expect(item).toEqual({ type: 'end' });
    }

    expect(onHeard).toHaveBeenCalledTimes(2);
  });
});
