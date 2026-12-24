import { useParams } from '@tanstack/react-router';
import { ReportChat } from '@/features/reports/components/chat/report-chat';

/**
 * The report assistant: with no conversation in the address, the example
 * questions to start from; with one, that conversation with every turn it had.
 *
 * The first message adds the conversation to the address (replacing it, not
 * pushing), and the chat stays mounted through it, so the box keeps its focus
 * and nothing flashes.
 */
export function GeneratePage() {
  const { conversationId } = useParams({ strict: false });

  return <ReportChat conversationId={conversationId} />;
}
