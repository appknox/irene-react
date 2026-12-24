import { createFileRoute } from '@tanstack/react-router';
import { redirectToPage } from '@/actions/redirect-to-page';

/* Reporting has no landing page: it opens on the page that generates a report. */
export const Route = createFileRoute('/_authenticated/dashboard_/reports/')({
  beforeLoad: () => redirectToPage('/dashboard/reports/generate'),
});
