import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { DiscoverLayout } from '@/features/storeknox/pages/discover';

/* Discovery's heading and tabs, around whichever page is open. */
export const Route = createFileRoute('/_authenticated/dashboard_/storeknox/discover')({
  staticData: { pageTitle: () => akMT('storeknox.discoverHeader') },
  component: DiscoverLayout,
});
