import type { ApiConversationEvent } from '@irene/api/services/conversation';

/** What a conversation's stream hands over: an event, or the end of the conversation's run. */
export type ConversationStreamItem =
  { type: 'event'; event: ApiConversationEvent } | { type: 'end' };

/** How a run of the stream finished. */
export type StreamOutcome = 'end' | 'aborted' | 'fallback';

/** How many times a stream that failed or closed without an end is opened again before polling takes over. */
export const MAX_STREAM_RETRIES = 3;

/** How long the first reconnect waits; each one after waits twice as long. */
export const STREAM_BACKOFF_MS = 500;

interface RunStreamOptions {
  /** Opens the stream after an event id; `onHeard` runs on everything that arrives. */
  open: (
    after: number,
    signal: AbortSignal,
    onHeard: () => void
  ) => AsyncIterable<ConversationStreamItem>;
  /** The id of the last event applied, which a reconnect resumes after. */
  getAfter: () => number;
  /** Applies events as they arrive. */
  onEvents: (events: ApiConversationEvent[]) => void;
  /** Runs on everything the stream delivers, keep-alives included. */
  onHeard?: () => void;
  signal: AbortSignal;
  /** Waits between tries; a test replaces it. */
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
}

/** Waits, or stops waiting when aborted. */
const abortableSleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);

    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });

/**
 * Follows a conversation's event stream to its end.
 *
 * Each event goes to `onEvents` as it arrives. A stream that fails, or closes
 * without an `end`, is opened again after a growing wait (0.5 s, 1 s, 2 s),
 * resuming after the last event applied, at most three times; after that the
 * caller is told to poll instead. A try that delivered something starts the
 * count again, since the connection was working.
 *
 * @param options - How to open the stream, where to resume, and what to do with events.
 * @returns `end` when the conversation went idle, `aborted` when stopped from outside, `fallback` after the retries ran out.
 */
export async function runStream({
  open,
  getAfter,
  onEvents,
  onHeard,
  signal,
  sleep = abortableSleep,
}: RunStreamOptions): Promise<StreamOutcome> {
  let failures = 0;

  while (!signal.aborted) {
    let delivered = false;

    /* A keep-alive shows the connection works as much as an event does. */
    const heard = () => {
      delivered = true;
      onHeard?.();
    };

    try {
      for await (const item of open(getAfter(), signal, heard)) {
        if (item.type === 'end') {
          return 'end';
        }

        heard();
        onEvents([item.event]);
      }
    } catch {
      /* A failed connection and one that closed early are the same to the caller: open it again. */
    }

    if (signal.aborted) {
      break;
    }

    failures = delivered ? 1 : failures + 1;

    if (failures > MAX_STREAM_RETRIES) {
      return 'fallback';
    }

    await sleep(STREAM_BACKOFF_MS * 2 ** (failures - 1), signal);
  }

  return 'aborted';
}
