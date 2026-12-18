import { createFileRoute } from '@tanstack/react-router';
import { RaspThreatEventsPage } from '@/features/rasp';

/* The events tab, which the section opens on. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats/')({
  component: function ThreatEventsRoute() {
    return <RaspThreatEventsPage search={Route.useSearch()} />;
  },
});
