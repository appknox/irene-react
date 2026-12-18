import { createFileRoute } from '@tanstack/react-router';
import { RaspThreatPatternsPage } from '@/features/rasp';

/* The patterns clustered from the events, the section's second tab. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats/patterns')({
  component: RaspThreatPatternsPage,
});
