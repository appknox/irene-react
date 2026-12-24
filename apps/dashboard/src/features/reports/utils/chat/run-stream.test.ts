import { describe, expect, it, vi } from 'vitest';

import type { ApiConversationEvent } from '@irene/api/services/conversation';

import { runStream, type ConversationStreamItem } from './run-stream';

const event = (id: number): ApiConversationEvent => ({
  id,
  turn: 1,
  type: 'state',
  created_on: '2026-12-02T10:00:00Z',
  payload: { status: 'running' },
});

/** A stream that yields items, then throws or just closes. */
async function* streamOf(
  items: ConversationStreamItem[],
  failure?: Error
): AsyncGenerator<ConversationStreamItem> {
  for (const item of items) {
    yield item;
  }

  if (failure) {
    throw failure;
  }
}

/** Runs the stream against scripted connections, recording where each was opened from and how long it waited. */
const run = async (
  connections: (() => AsyncGenerator<ConversationStreamItem>)[],
  signal = new AbortController().signal
) => {
  const opened: number[] = [];
  const waits: number[] = [];
  const seen: number[] = [];
  let index = 0;

  const outcome = await runStream({
    open: (after) => {
      opened.push(after);

      return connections[Math.min(index++, connections.length - 1)]();
    },
    getAfter: () => seen.at(-1) ?? 0,
    onEvents: (events) => seen.push(...events.map((item) => item.id)),
    signal,
    sleep: async (ms) => {
      waits.push(ms);
    },
  });

  return { outcome, opened, waits, seen };
};

describe('runStream', () => {
  it('hands over the events and stops at the end', async () => {
    const { outcome, seen, opened } = await run([
      () =>
        streamOf([
          { type: 'event', event: event(1) },
          { type: 'event', event: event(2) },
          { type: 'end' },
        ]),
    ]);

    expect(outcome).toBe('end');
    expect(seen).toEqual([1, 2]);
    expect(opened).toEqual([0]);
  });

  it('opens the stream again after the last event when it closes without an end, waiting longer each time it fails', async () => {
    const { outcome, opened, waits, seen } = await run([
      () => streamOf([{ type: 'event', event: event(1) }]),
      () => streamOf([], new Error('lost')),
      () => streamOf([{ type: 'event', event: event(2) }, { type: 'end' }]),
    ]);

    expect(outcome).toBe('end');
    expect(opened).toEqual([0, 1, 1]);
    expect(waits).toEqual([500, 1000]);
    expect(seen).toEqual([1, 2]);
  });

  it('falls back to polling after three failed reconnects', async () => {
    const { outcome, opened, waits } = await run([() => streamOf([], new Error('down'))]);

    expect(outcome).toBe('fallback');
    expect(opened).toHaveLength(4);
    expect(waits).toEqual([500, 1000, 2000]);
  });

  it.each([404, 410])(
    'polls at once, without a retry, when the server answers %i for the stream',
    async (status) => {
      const missing = Object.assign(new Error('no stream'), { status });
      const { outcome, opened, waits } = await run([() => streamOf([], missing)]);

      expect(outcome).toBe('fallback');
      expect(opened).toHaveLength(1);
      expect(waits).toEqual([]);
    }
  );

  it('retries a stream the server refuses for a passing reason, such as a 503', async () => {
    const down = Object.assign(new Error('busy'), { status: 503 });
    const { outcome, opened } = await run([() => streamOf([], down)]);

    expect(outcome).toBe('fallback');
    expect(opened).toHaveLength(4);
  });

  it('counts a connection that delivered events as working, so a long run is not given up on', async () => {
    const { outcome, opened } = await run([
      () => streamOf([{ type: 'event', event: event(1) }]),
      () => streamOf([{ type: 'event', event: event(2) }]),
      () => streamOf([{ type: 'event', event: event(3) }]),
      () => streamOf([{ type: 'event', event: event(4) }]),
      () => streamOf([{ type: 'end' }]),
    ]);

    expect(outcome).toBe('end');
    expect(opened).toEqual([0, 1, 2, 3, 4]);
  });

  it('stops without a fallback when aborted', async () => {
    const controller = new AbortController();

    const open = vi.fn(() => {
      controller.abort();

      return streamOf([], new Error('aborted'));
    });

    const outcome = await runStream({
      open,
      getAfter: () => 0,
      onEvents: () => undefined,
      signal: controller.signal,
      sleep: async () => undefined,
    });

    expect(outcome).toBe('aborted');
    expect(open).toHaveBeenCalledOnce();
  });
});
