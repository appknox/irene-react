import { ConversationService, type ApiConversationEvent } from '@irene/api/services/conversation';
import { ReportService } from '@irene/api/services/report';
import { createSseParser, type SseMessage } from '@/features/reports/utils/chat/sse';
import type { ConversationStreamItem } from '@/features/reports/utils/chat/run-stream';

import type { ReportChatDataSource } from './types';

/** The event types the stream carries, as the events endpoint names them. */
const EVENT_TYPES = new Set(['step', 'message', 'reply', 'report', 'question', 'action', 'state']);

/** One stream message as an item: an event, the end, or nothing for what this client does not know. */
function toStreamItem(message: SseMessage): ConversationStreamItem | null {
  if (message.event === 'end') {
    return { type: 'end' };
  }

  if (!EVENT_TYPES.has(message.event)) {
    return null;
  }

  const event = JSON.parse(message.data) as ApiConversationEvent;

  return {
    type: 'event',
    event: message.id && !event.id ? { ...event, id: Number(message.id) } : event,
  };
}

/**
 * How long the stream may stay silent before it is taken as lost. Luna writes a
 * heartbeat every 15 seconds, so three missed in a row mean the connection is
 * gone, as it is when a weak network drops it without closing it.
 */
export const STREAM_SILENCE_MS = 45_000;

/**
 * Reads a conversation's server-sent events with `fetch`, whose headers can carry
 * the credential. It yields events as their lines complete, and stops after the
 * `end` event or when the body closes. A stream silent for `STREAM_SILENCE_MS`,
 * opening or open, fails, so the caller opens it again or polls instead.
 */
async function* streamConversation(
  id: string,
  after: number,
  signal: AbortSignal,
  onHeard?: () => void
): AsyncGenerator<ConversationStreamItem> {
  const silence = new AbortController();
  let silenceTimer: ReturnType<typeof setTimeout> | undefined;

  /* Starts the silence count again: when the stream opens, and on every piece it delivers. */
  const restartSilence = () => {
    clearTimeout(silenceTimer);

    silenceTimer = setTimeout(
      () => silence.abort(new Error('The event stream went silent.')),
      STREAM_SILENCE_MS
    );
  };

  /* Only what the server sends counts as heard: a stream refused on opening must not pass for a working one. */
  const heard = () => {
    onHeard?.();
    restartSilence();
  };

  restartSilence();

  try {
    yield* readStream(id, after, AbortSignal.any([signal, silence.signal]), heard);
  } finally {
    clearTimeout(silenceTimer);
  }
}

/** Reads the stream's events, telling `heard` of every piece of the body that arrives. */
async function* readStream(
  id: string,
  after: number,
  signal: AbortSignal,
  heard: () => void
): AsyncGenerator<ConversationStreamItem> {
  const response = await ConversationService.openEventStream(id, { after, signal });
  const reader = response.body?.getReader();

  if (!reader) {
    return;
  }

  const decoder = new TextDecoder();
  const pending: ConversationStreamItem[] = [];

  const parser = createSseParser((message) => {
    const item = toStreamItem(message);

    if (item) {
      pending.push(item);
    }
  });

  try {
    for (;;) {
      const { done, value } = await reader.read();

      if (done) {
        return;
      }

      heard();
      parser.push(decoder.decode(value, { stream: true }));

      while (pending.length > 0) {
        const item = pending.shift();

        if (item) {
          yield item;

          if (item.type === 'end') {
            return;
          }
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

/** The data source that talks to Luna's API. */
export const apiReportChatSource: ReportChatDataSource = {
  start: (body) => ConversationService.startConversation(body),
  conversation: (id) => ConversationService.getConversation(id),
  postMessage: (id, body) => ConversationService.postMessage(id, body),
  removeMessage: (id, messageId) => ConversationService.removeMessage(id, messageId),
  updateMessage: (id, messageId, body) => ConversationService.updateMessage(id, messageId, body),
  cancel: (id) => ConversationService.cancel(id),
  events: (id, after) => ConversationService.getEvents(id, after),
  stream: streamConversation,
  report: (id) => ReportService.getReport(id),
  preview: (id, body) => ReportService.previewReport(id, body),
};
