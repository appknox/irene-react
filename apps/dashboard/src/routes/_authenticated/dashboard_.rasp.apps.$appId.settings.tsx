import { createFileRoute } from '@tanstack/react-router';
import { RaspAppSettings } from '@/features/rasp';

/* An app's settings and API keys. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId/settings')({
  component: function AppSettingsRoute() {
    const { appId } = Route.useParams();

    return <RaspAppSettings appId={appId} />;
  },
});
