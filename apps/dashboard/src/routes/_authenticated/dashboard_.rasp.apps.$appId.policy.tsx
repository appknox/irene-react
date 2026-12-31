import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { RaspAppPolicy } from '@/features/rasp';

/* What an app's protections do, and how that came to be. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId/policy')({
  validateSearch: z.object({ view: z.enum(['history']).optional().catch(undefined) }),
  component: function AppPolicyRoute() {
    const { appId } = Route.useParams();

    return <RaspAppPolicy key={appId} appId={appId} />;
  },
});
