import { createFileRoute } from '@tanstack/react-router';
import { redirectToPage } from '@/actions/redirect-to-page';

/* The bare address opens the overview, under the same parent. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId/'
)({
  beforeLoad: ({ params }) =>
    redirectToPage(
      '/dashboard/sbom/apps/$sbomProjectId/scans/$sbomFileId/components/$sbomComponentId/$sbomComponentParentId/overview',
      params
    ),
});
