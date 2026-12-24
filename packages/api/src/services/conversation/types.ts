import type { ENUMS } from '@irene/enums';

/** Where a turn stands: pending, processing, completed or failed. */
export type ApiTurnStatus = (typeof ENUMS.AI_REPORTING_REQUEST_STATUS)['BASE_VALUES'][number];

/** What one turn turned out to be. `action` is performed by the UI. */
export type ApiTurnKind = 'report' | 'action' | 'reply' | 'question' | 'cancelled';

/** Something the agent asked the UI to do with the report on screen. */
export interface ApiTurnAction {
  name: 'save' | 'schedule_email' | 'add_to_dashboard' | 'download';
  /** For `schedule_email`: how often the report is emailed. */
  every_days?: number;
  /** For `download`: the format asked for. */
  report_type?: 'csv' | 'xlsx';
}

/** One question the agent asks. */
export interface ApiQuestion {
  header: string;
  question: string;
  options: { label: string; description?: string }[];
  multi_select: boolean;
}

/** A call of the agent's question tool: one or several questions answered together, under the call's id. */
export interface ApiQuestionCall {
  id: string;
  questions: ApiQuestion[];
}

/** The report a turn made, in one line; its rows come from the report endpoints. */
export interface ApiTurnReport {
  id: number;
  title: string;
  report_type: 'csv' | 'xlsx' | null;
  /** How many rows the agent's query returned when it ran; null for reports made before this was kept. The preview has the live count. */
  row_count: number | null;
  created_on: string;
}

/** One run of the agent for a message. There is no row count here: the preview says how many rows there are. */
export interface ApiTurn {
  id: number;
  query: string;
  kind: ApiTurnKind | null;
  reply: string | null;
  suggestions: string[];
  action: ApiTurnAction | null;
  questions: ApiQuestionCall[] | null;
  thought_seconds: number | null;
  status: ApiTurnStatus;
  error: boolean;
  error_message: string | null;
  cancel_requested: boolean;
  report: ApiTurnReport | null;
  created_on: string;
  finished_on: string | null;
}

/** `idle` or `running`; one turn runs at a time. */
export type ApiConversationStatus = 'idle' | 'running';

/** A conversation as the chat header and a list show it. */
export interface ApiConversation {
  id: string;
  title: string;
  status: ApiConversationStatus;
  current_report: number | null;
  /** Increases on every change; sent back with a message to detect a stale view. */
  version: number;
  created_on: string;
  updated_on: string;
}

/**
 * How a message sent while the agent works is used: `send` steers the running turn at its next step,
 * `queue` runs as a turn of its own when the current one ends.
 */
export type ApiMessageMode = 'send' | 'queue';

/** Where a message stands. A steering message is `pending` until it is handed to the running turn. */
export type ApiMessageStatus = 'pending' | 'delivered' | 'queued' | 'removed';

/** A message the user sent. */
export interface ApiConversationMessage {
  id: number;
  text: string;
  mode: ApiMessageMode;
  status: ApiMessageStatus;
  /** Whether it is the message that started its turn. */
  starts_turn: boolean;
  /** The turn it started or was delivered to; null while it waits. */
  turn: number | null;
  answers: ApiReportAnswers | null;
  idempotency_key: string | null;
  created_on: string;
}

/** The whole conversation: its header, its turns and its messages, oldest first. */
export interface ApiConversationDetail {
  conversation: ApiConversation;
  turns: ApiTurn[];
  messages: ApiConversationMessage[];
}

/** A page of the conversation list. */
export interface ApiConversationList {
  count: number;
  next: string | null;
  previous: string | null;
  results: ApiConversation[];
}

/** What the answers to a call look like: one question answers with `selected`, several by header, or the call is declined. */
export type ApiReportAnswers = Record<
  string,
  | { selected?: string[]; custom_answer?: string }
  | { cancelled: true }
  | Record<string, { selected?: string[]; custom_answer?: string }>
>;

/** What starting a conversation sends. */
export interface ApiConversationCreate {
  text: string;
  idempotency_key?: string;
}

/** What starting a conversation answers. A repeated key answers with the same conversation and starts nothing. */
export interface ApiConversationStarted {
  conversation: ApiConversation;
  message: ApiConversationMessage;
  turn: ApiTurn;
  /** The last event written so far; the events to read start after it. */
  last_event_id: number;
}

/** What sending a message sends: text, answers to the pending questions, or both. */
export interface ApiMessageCreate {
  text?: string;
  mode?: ApiMessageMode;
  answers?: ApiReportAnswers;
  idempotency_key?: string;
  version?: number;
}

/** What changing a queued message sends: new words, which keep its place in the queue, and/or `send` to promote it. */
export interface ApiMessageUpdate {
  text?: string;
  /** `send` turns a queued message into a steering one for the running turn, or starts the turn when idle. */
  mode?: 'send';
}

/** What changing a message answers. */
export interface ApiMessageUpdated {
  message: ApiConversationMessage;
  conversation?: ApiConversation;
}

/** What sending a message answers; `turn` is set when it started one. */
export interface ApiMessageSent {
  conversation: ApiConversation;
  message: ApiConversationMessage;
  turn: ApiTurn | null;
  /** The last event written so far; the events to read start after it. */
  last_event_id: number;
}

/** One event of the conversation's log, which never holds rows. */
export type ApiConversationEvent = { id: number; turn: number | null; created_on: string } & (
  | { type: 'step'; payload: { kind: string; label: string; at: string; detail?: unknown } }
  | {
      type: 'message';
      payload: {
        id: number;
        text: string;
        mode: ApiMessageMode;
        status: ApiMessageStatus;
        starts_turn: boolean;
        turn_id: number | null;
      };
    }
  | { type: 'reply'; payload: { text: string; kind: string } }
  | {
      type: 'report';
      payload: {
        report_id: number;
        title: string;
        report_type: 'csv' | 'xlsx' | null;
        row_count: number | null;
        suggestions: string[];
      };
    }
  | { type: 'question'; payload: { questions: ApiQuestionCall[] } }
  | { type: 'action'; payload: ApiTurnAction }
  | {
      type: 'state';
      payload: {
        status?: ApiConversationStatus;
        cancelling?: boolean;
        error?: boolean;
        message?: string;
      };
    }
);

/** What reading the events answers: those after the cursor, and where to read from next. */
export interface ApiConversationEvents {
  events: ApiConversationEvent[];
  next_after: number;
  conversation: { status: ApiConversationStatus; version: number };
}
