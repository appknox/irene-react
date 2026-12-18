import { createFileRoute } from '@tanstack/react-router';
import { RaspAppBuildsPanel } from '@/features/rasp';

/* An app's wrap jobs. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId/builds')({
  component: function AppBuildsRoute() {
    const { appId } = Route.useParams();

    return <RaspAppBuildsPanel appId={appId} />;
  },
});
