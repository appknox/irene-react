import { createFileRoute, redirect } from '@tanstack/react-router';

/* Reports was a tab of Integrations; an address saved then leads to its own page. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/integrations_/reports')({
  beforeLoad: ({ location }) => {
    throw redirect({ to: '/dashboard/rasp/reports', hash: location.hash, replace: true });
  },
});
