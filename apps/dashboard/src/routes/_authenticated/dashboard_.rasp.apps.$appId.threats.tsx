import { createFileRoute } from '@tanstack/react-router';
import { RaspAppThreats, raspThreatsSearch } from '@/features/rasp';

/* What was detected on an app, as events and as devices. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId/threats')({
  validateSearch: raspThreatsSearch,
  component: function AppThreatsRoute() {
    const { appId } = Route.useParams();

    return <RaspAppThreats appId={appId} />;
  },
});
