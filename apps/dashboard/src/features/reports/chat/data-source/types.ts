import type { ConversationStreamItem } from '@/features/reports/chat/stream/run-stream';

import type {
  ApiConversationCreate,
  ApiConversationDetail,
  ApiConversationEvents,
  ApiConversationStarted,
  ApiMessageCreate,
  ApiMessageSent,
  ApiMessageUpdate,
  ApiMessageUpdated,
} from '@irene/api/services/conversation';

import type {
  ApiReport,
  ApiReportPreview,
  ApiReportPreviewRequest,
} from '@irene/api/services/report';

/**
 * Everything the report chat reads from and tells Luna.
 *
 * Two implementations stand behind it: the API, and a mock that plays a
 * conversation from fixtures. Nothing above this interface knows which one
 * answers, so moving to a streaming endpoint changes this module and the
 * hook that reads the events, and nothing else.
 */
export interface ReportChatDataSource {
  /** Starts a conversation with its first message, which starts its first turn. */
  start: (body: ApiConversationCreate) => Promise<ApiConversationStarted>;

  /** Reads a conversation with all its turns and messages. */
  conversation: (id: string) => Promise<ApiConversationDetail>;

  /**
   * Sends a message: a new turn when the conversation is idle; while it runs,
   * `send` steers the turn at its next step and `queue` runs after it.
   */
  postMessage: (id: string, body: ApiMessageCreate) => Promise<ApiMessageSent>;

  /** Takes back a message that has not been delivered. */
  removeMessage: (id: string, messageId: number) => Promise<void>;

  /** Changes a message not yet delivered: its words, or `mode: 'send'` to promote it; a 409 means it is already past that. */
  updateMessage: (
    id: string,
    messageId: number,
    body: ApiMessageUpdate
  ) => Promise<ApiMessageUpdated>;

  /** Asks the running turn to stop. */
  cancel: (id: string) => Promise<void>;

  /** Reads the conversation's events after a cursor. */
  events: (id: string, after: number) => Promise<ApiConversationEvents>;

  /**
   * Follows the conversation's events as they happen, resuming after an event id.
   * It yields events, ends with an `end` item once the conversation is idle, and
   * throws or finishes early when the connection is lost. `onHeard` runs on
   * everything that arrives, the server's keep-alives included, so the page can
   * tell a quiet turn from a lost connection.
   */
  stream: (
    id: string,
    after: number,
    signal: AbortSignal,
    onHeard?: () => void
  ) => AsyncIterable<ConversationStreamItem>;

  /** Reads one report: its title, columns and charts. */
  report: (id: number) => Promise<ApiReport>;

  /** Runs a report live and reads a page of its rows. */
  preview: (id: number, body: ApiReportPreviewRequest) => Promise<ApiReportPreview>;
}
