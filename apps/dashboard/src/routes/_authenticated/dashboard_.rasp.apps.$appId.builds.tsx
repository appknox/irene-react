import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { RASP_BUILD_STATUSES } from '@irene/api/services/rasp';
import { RaspAppBuilds } from '@/features/rasp';

/* An app's builds. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/$appId/builds')({
  /* The filter, the page and the open build, so a link reproduces them; a value out of range is dropped. */
  validateSearch: z.object({
    status: z.enum(RASP_BUILD_STATUSES).optional().catch(undefined),
    limit: z.number().int().positive().max(100).optional().catch(undefined),
    offset: z.number().int().nonnegative().max(10_000).optional().catch(undefined),
    build: z.string().max(64).optional().catch(undefined),
  }),
  component: function AppBuildsRoute() {
    const { appId } = Route.useParams();

    return <RaspAppBuilds appId={appId} />;
  },
});
