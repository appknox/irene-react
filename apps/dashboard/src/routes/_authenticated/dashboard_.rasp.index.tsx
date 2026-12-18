import { createFileRoute, redirect } from '@tanstack/react-router';

/* RASP has no landing page: it opens on the apps it protects. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/')({
  beforeLoad: () => {
    throw redirect({ to: '/dashboard/rasp/apps', replace: true });
  },
});
