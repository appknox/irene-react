import { apiReportChatSource } from './api';
import { createMockReportChatSource } from './mock';
import type { ReportChatDataSource } from './types';

export type { ReportChatDataSource } from './types';

/** The data sources on offer. */
type SourceName = 'api' | 'mock';

/**
 * Which data source answers: `VITE_REPORT_CHAT_SOURCE=api` or `=mock`.
 *
 * It is the API unless the variable asks for the mock, which plays a
 * conversation from fixtures with no backend.
 */
const configured = import.meta.env.VITE_REPORT_CHAT_SOURCE;

const SOURCE_NAME: SourceName = configured === 'mock' ? 'mock' : 'api';

let source: ReportChatDataSource =
  SOURCE_NAME === 'mock' ? createMockReportChatSource() : apiReportChatSource;

/**
 * The data source the report chat uses.
 *
 * @returns The mock or the API, as configured.
 */
export const getReportChatSource = () => source;

/**
 * Swaps the data source, for a test that plays a conversation of its own.
 *
 * @param next - The source to use from now on.
 */
export const setReportChatSource = (next: ReportChatDataSource) => {
  source = next;
};

/** Whether the chat is playing from fixtures, so the page can say so. */
export const isReportChatMocked = () => source !== apiReportChatSource;

/** How a running conversation's events arrive: `stream` (server-sent events, with polling as the fallback) or `poll`. */
export type ReportChatTransport = 'stream' | 'poll';

/** `VITE_REPORT_CHAT_TRANSPORT=poll` forces polling; anything else streams, and polls if the stream keeps failing. */
let transport: ReportChatTransport =
  import.meta.env.VITE_REPORT_CHAT_TRANSPORT === 'poll' ? 'poll' : 'stream';

/**
 * How the chat follows a running conversation.
 *
 * @returns The transport in use.
 */
export const getReportChatTransport = () => transport;

/**
 * Swaps the transport, for a test that wants polling.
 *
 * @param next - The transport to use from now on.
 */
export const setReportChatTransport = (next: ReportChatTransport) => {
  transport = next;
};
