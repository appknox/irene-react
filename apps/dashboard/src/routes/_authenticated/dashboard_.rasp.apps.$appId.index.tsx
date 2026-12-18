import { createFileRoute } from '@tanstack/react-router';
import { RaspAppOverview } from '@/features/rasp';

/* An app opens on its overview. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId/')({
  component: function AppOverviewRoute() {
    const { appId } = Route.useParams();

    return <RaspAppOverview appId={appId} />;
  },
});
