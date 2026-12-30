import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';

/* The overview tab; the parent route draws it. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId/overview'
)({
  staticData: { pageTitle: sbomRouteTitle(() => akMT('overview')) },
});
