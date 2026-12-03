import { getRouteApi } from '@tanstack/react-router';
import { ReportChat } from '@/features/reports/chat/report-chat';

const chatRoute = getRouteApi('/_authenticated/dashboard_/reports/chat/$conversationId');

/**
 * Where a report starts: the report assistant with no conversation yet, showing
 * the example questions. The first message moves it to the conversation's own
 * address.
 */
export function GeneratePage() {
  return <ReportChat />;
}

/** A conversation reopened by its address, with every turn it had. */
export function ConversationPage() {
  const { conversationId } = chatRoute.useParams();

  return <ReportChat key={conversationId} conversationId={conversationId} />;
}
