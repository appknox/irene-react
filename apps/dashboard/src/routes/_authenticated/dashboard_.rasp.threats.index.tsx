import { createFileRoute } from '@tanstack/react-router';
import { RaspThreatOverviewPage } from '@/features/rasp';

/* The Overview tab, which Threat Center opens on. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats/')({
  component: RaspThreatOverviewPage,
});
