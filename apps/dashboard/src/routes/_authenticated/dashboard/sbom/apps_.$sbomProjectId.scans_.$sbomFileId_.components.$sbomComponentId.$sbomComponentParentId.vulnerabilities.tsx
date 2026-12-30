import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';

/* The vulnerabilities tab; the parent route draws it. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId/vulnerabilities'
)({
  staticData: { pageTitle: sbomRouteTitle(() => akMT('vulnerabilities')) },
});
