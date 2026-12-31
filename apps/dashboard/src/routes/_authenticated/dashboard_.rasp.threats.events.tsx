import { createFileRoute } from '@tanstack/react-router';
import { RaspThreatEventsPage } from '@/features/rasp';

/* The Events tab of Threat Center. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats/events')({
  component: RaspThreatEventsPage,
});
