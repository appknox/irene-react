import { createFileRoute } from '@tanstack/react-router';
import { redirectToPage } from '@/actions/redirect-to-page';

/* Account settings has no landing page: it opens on the general tab, as irene's route does. */
export const Route = createFileRoute('/_authenticated/dashboard/settings/')({
  beforeLoad: () => redirectToPage('/dashboard/settings/general'),
});
