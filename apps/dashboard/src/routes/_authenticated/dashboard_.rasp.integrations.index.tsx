import { createFileRoute } from '@tanstack/react-router';
import { RaspSinksPage } from '@/features/rasp';

/* Integrations opens on its sinks. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations/')({
  component: RaspSinksPage,
});
