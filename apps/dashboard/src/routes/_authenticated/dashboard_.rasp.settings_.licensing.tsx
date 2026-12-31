import { createFileRoute, redirect } from '@tanstack/react-router';

/* Licensing was a tab of Settings; an address saved then leads to its own page. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/settings_/licensing')({
  beforeLoad: ({ location }) => {
    throw redirect({ to: '/dashboard/rasp/licensing', hash: location.hash, replace: true });
  },
});
