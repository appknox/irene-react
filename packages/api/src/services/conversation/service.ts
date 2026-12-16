import { apiRequest, openEventStream, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';

import type {
  ApiConversationCreate,
  ApiConversationDetail,
  ApiConversationEvents,
  ApiConversationList,
  ApiConversationStarted,
  ApiMessageCreate,
  ApiMessageSent,
  ApiMessageUpdate,
  ApiMessageUpdated,
} from '@irene/api/services/conversation';

import { ConversationEndpoints } from './endpoints';

/**
 * Talks to Luna's report assistant, which works in conversations: a message
 * starts a turn, the turn runs in the background, and its progress is read from
 * the conversation's event log.
 *
 * Only a turn that makes a report counts against the organization's monthly
 * allowance; starting one with none left is refused with a 429.
 */
export default class ConversationService {
  /**
   * Starts a conversation with its first message, which starts its first turn.
   * A send that gets no answer is abandoned like a read; sending it again with the
   * same key is harmless, since Luna answers a repeat with what it already took.
   *
   * @param body - The text, and a key that makes a repeat of the request harmless.
   * @returns The conversation and the turn Luna has started.
   */
  public static readonly startConversation = (body: ApiConversationCreate) =>
    apiRequest.post<ApiConversationStarted>(ConversationEndpoints.list(), body, {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Lists the account's conversations, most recently active first.
   *
   * @param params.limit - The page size.
   * @param params.offset - The first conversation.
   * @returns A page of conversations.
   */
  public static readonly getConversations = (params: { limit?: number; offset?: number } = {}) =>
    apiRequest.get<ApiConversationList>(ConversationEndpoints.list(), { params });

  /**
   * Reads a conversation with all its turns and messages.
   *
   * @param id - The conversation.
   * @returns The conversation, its turns and its messages, oldest first.
   */
  public static readonly getConversation = (id: string) =>
    apiRequest.get<ApiConversationDetail>(ConversationEndpoints.detail(id), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Sends a message. Idle, it starts a turn; running, `send` steers the turn at its
   * next step and `queue` runs it as the next turn. Answers resume a question the
   * last turn ended on. A stale `version` is refused with 409 VERSION_CONFLICT.
   *
   * @param id - The conversation.
   * @param body - The message.
   * @returns The message, and the turn it started if it started one.
   */
  public static readonly postMessage = (id: string, body: ApiMessageCreate) =>
    apiRequest.post<ApiMessageSent>(ConversationEndpoints.messages(id), body, {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Changes a message that has not been delivered: its words, which keep its place in
   * the queue, or `mode: 'send'`, which promotes a queued message to a steering one
   * (or starts its turn when the conversation is idle). A message already delivered,
   * started or removed is refused with a 409.
   *
   * @param id - The conversation.
   * @param messageId - The message.
   * @param body - What to change.
   * @returns The message as it now stands.
   */
  public static readonly updateMessage = (id: string, messageId: number, body: ApiMessageUpdate) =>
    apiRequest.patch<ApiMessageUpdated>(ConversationEndpoints.message(id, messageId), body);

  /**
   * Takes back a message that has not been delivered.
   *
   * @param id - The conversation.
   * @param messageId - The message.
   */
  public static readonly removeMessage = (id: string, messageId: number) =>
    apiRequest.delete<void>(ConversationEndpoints.message(id, messageId));

  /**
   * Asks the running turn to stop. Queued messages are not dropped; they run next.
   *
   * @param id - The conversation.
   */
  public static readonly cancel = (id: string) =>
    apiRequest.post<void>(ConversationEndpoints.cancel(id), undefined, {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Reads the events after a cursor, in order.
   *
   * @param id - The conversation.
   * @param after - The id of the last event already read.
   * @returns The events, the cursor to read from next and where the conversation stands.
   */
  public static readonly getEvents = (id: string, after: number) =>
    apiRequest.get<ApiConversationEvents>(ConversationEndpoints.events(id), {
      params: { after },
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Opens the conversation's event stream, which writes each event as it happens and
   * ends with an `end` event once the conversation is idle.
   *
   * @param id - The conversation.
   * @param options.after - The id of the last event already read; the stream resumes after it.
   * @param options.signal - Aborts the stream.
   * @returns The response, whose body is the event stream.
   */
  public static readonly openEventStream = (
    id: string,
    options: { after?: number; signal?: AbortSignal }
  ) =>
    openEventStream(ConversationEndpoints.stream(id), {
      signal: options.signal,
      lastEventId: options.after,
    });
}
