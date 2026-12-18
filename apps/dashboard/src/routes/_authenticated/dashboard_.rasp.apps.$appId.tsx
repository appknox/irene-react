import { createFileRoute } from '@tanstack/react-router';

import { RaspAppDetailLayout } from '@/features/rasp';
import type { RouterPageTitleContext } from '@/router';

/* One app: its header and tabs around whichever tab is open. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId')({
  staticData: {
    pageTitle: ({ params }: RouterPageTitleContext<'/dashboard/rasp/apps/$appId'>) => params.appId,
  },
  component: function AppDetailRoute() {
    const { appId } = Route.useParams();

    return <RaspAppDetailLayout appId={appId} />;
  },
});
