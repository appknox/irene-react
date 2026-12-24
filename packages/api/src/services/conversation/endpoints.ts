import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the report assistant's conversations, served by Luna under the v1 namespace. */
export const ConversationEndpoints = {
  /** Lists the account's conversations, most recently active first (GET), and starts one with its first message (POST). */
  list: () => `${API_NAMESPACES.v1}/ai_reporting/conversations` as const,

  /** Reads one conversation with its turns and messages (GET). */
  detail: (id: string) => `${ConversationEndpoints.list()}/${encodeURIComponent(id)}` as const,

  /** Sends a message: a new turn when idle, a steering or queued message while running (POST). */
  messages: (id: string) => `${ConversationEndpoints.detail(id)}/messages` as const,

  /** Takes back a message that has not been delivered (DELETE, answers 204). */
  message: (id: string, messageId: string | number) =>
    `${ConversationEndpoints.messages(id)}/${encodeURIComponent(messageId)}` as const,

  /** Asks the running turn to stop (POST, answers 204). */
  cancel: (id: string) => `${ConversationEndpoints.detail(id)}/cancel` as const,

  /** The conversation's log as server-sent events, resumed after the Last-Event-ID header (GET). */
  stream: (id: string) => `${ConversationEndpoints.detail(id)}/stream` as const,

  /** The conversation's log, read in order by id while it runs (GET). */
  events: (id: string) => `${ConversationEndpoints.detail(id)}/events` as const,
};
