import { ConversationService, type ApiConversationEvent } from '@irene/api/services/conversation';
import { ReportService } from '@irene/api/services/report';
import { createSseParser, type SseMessage } from '@/features/reports/chat/stream/sse';
import type { ConversationStreamItem } from '@/features/reports/chat/stream/run-stream';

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
 * Reads a conversation's server-sent events with `fetch`, whose headers can carry
 * the credential. It yields events as their lines complete, and stops after the
 * `end` event or when the body closes.
 */
async function* streamConversation(
  id: string,
  after: number,
  signal: AbortSignal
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
